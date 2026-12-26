import { clamp, dist, type XZ } from "./sim.ts";
type Clip = "street" | "crowd" | "neighbour" | "baker";
export class BazaarSound {
  ctx?: AudioContext;
  scene?: GainNode;
  talk?: GainNode;
  air?: GainNode;
  hub?: GainNode;
  hubPan?: StereoPannerNode;
  buffer: Partial<Record<Clip, AudioBuffer>> = {};
  enabled = true;
  fx = 0.65;
  voice = 0.9;
  ready = false;
  private grain?: AudioBuffer;
  private alert = 0;
  private step = 0;
  private breath = 0;
  private police = 0;
  private line?: AudioBufferSourceNode;
  start() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      this.scene = c.createGain();
      this.scene.connect(c.destination);
      this.talk = c.createGain();
      this.talk.connect(c.destination);
      this.air = c.createGain();
      this.air.connect(this.scene);
      this.hub = c.createGain();
      this.hubPan = c.createStereoPanner();
      this.hub.connect(this.hubPan);
      this.hubPan.connect(this.scene);
      this.hub.gain.value = 0;
      this.air.gain.value = 0.61;
      this.grain = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const p = this.grain.getChannelData(0);
      for (let i = 0; i < p.length; i++) p[i] = Math.random() * 2 - 1;
      const clips: Clip[] = ["street", "crowd", "baker", "neighbour"];
      for (const k of clips)
        fetch(
          document.getElementById("clip-" + k)?.textContent ||
            import.meta.env.BASE_URL + "audio/" + k + ".mp3",
        )
          .then((r) => r.arrayBuffer())
          .then((a) => c.decodeAudioData(a))
          .then((buf) => {
            this.buffer[k] = buf;
            if (k === "street" || k === "crowd") {
              const src = c.createBufferSource();
              src.buffer = buf;
              src.loop = true;
              src.connect((k === "street" ? this.air : this.hub)!);
              src.start();
            }
          })
          .catch(() => console.warn("Missing audio:", k));
    }
    this.volume();
    void this.ctx.resume();
  }
  volume() {
    if (!this.ctx) return;
    this.scene!.gain.setTargetAtTime(
      this.enabled ? this.fx : 0,
      this.ctx.currentTime,
      0.02,
    );
    this.talk!.gain.setTargetAtTime(
      this.enabled ? this.voice : 0,
      this.ctx.currentTime,
      0.02,
    );
  }
  pause() {
    void this.ctx?.suspend();
  }
  say(key: "baker" | "neighbour", i: number, pan = 0) {
    if (!this.ctx || !this.buffer[key]) return;
    try {
      this.line?.stop();
    } catch {}
    const c = this.ctx,
      src = (this.line = c.createBufferSource()),
      p = c.createStereoPanner();
    p.pan.value = pan;
    src.buffer = this.buffer[key]!;
    p.connect(this.talk!);
    src.connect(p);
    const starts =
      key === "baker" ? [1.72, 4.08, 8.2, 12] : [0.1, 4.08, 8.09, 12];
    src.start(0, starts[i], starts[i + 1] - starts[i] - 0.04);
  }
  burst(
    freq: number,
    len: number,
    vol: number,
    pan = 0,
    tonal = false,
    delay = 0,
  ) {
    const c = this.ctx;
    if (!c || !this.enabled) return;
    const step = c.currentTime + delay,
      v = c.createGain(),
      p = c.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    v.connect(p);
    p.connect(this.scene!);
    v.gain.setValueAtTime(0.001, step);
    v.gain.linearRampToValueAtTime(vol, step + len * 0.08);
    v.gain.exponentialRampToValueAtTime(0.0001, step + len);
    if (tonal) {
      const o = c.createOscillator();
      o.frequency.value = freq;
      o.connect(v);
      o.start(step);
      o.stop(step + len);
    } else {
      const o = c.createBufferSource(),
        filter = c.createBiquadFilter();
      o.buffer = this.grain!;
      o.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = 1.3;
      o.connect(filter);
      filter.connect(v);
      o.start(step);
      o.stop(step + len);
    }
  }
  impact(metal: boolean, pan = 0) {
    this.burst(metal ? 1350 : 320, 0.23, 0.69, pan);
    if (metal)
      for (const f of [430, 911, 1625, 2850])
        this.burst(f, 0.44, 0.082, pan, true);
  }
  shutter(pan: number) {
    for (let i = 0; i < 10; i++)
      this.burst(427 + Math.random() * 525, 0.18, 0.19, pan, false, 0.073 * i);
  }
  update(
    dt: number,
    player: XZ,
    hub: XZ,
    yaw: number,
    speed: number,
    chase: boolean,
    crowd: number,
    wet: number,
  ) {
    const c = this.ctx;
    if (!c) return;
    const d = dist(player, hub);
    this.air!.gain.setTargetAtTime(0.75 - wet * 0.35, c.currentTime, 0.2);
    this.hub!.gain.setTargetAtTime(
      crowd * Math.min(1, 16 / (1 + d)),
      c.currentTime,
      0.4,
    );
    this.hubPan!.pan.setTargetAtTime(
      clamp(
        ((player.x - hub.x) * Math.cos(yaw) +
          (hub.z - player.z) * Math.sin(yaw)) /
          (d + 1),
        -0.9,
        0.9,
      ),
      c.currentTime,
      0.1,
    );
    this.step -= dt;
    this.breath -= dt;
    this.police -= dt;
    if (speed > 0.6 && this.step < 0) {
      this.step = speed > 4 ? 0.28 : 0.41;
      this.burst(175, 0.19, 0.46);
      this.burst(1100, 0.12, 0.087);
    }
    this.alert = clamp(this.alert + dt * (chase ? 3 : -0.68), 0, 1);
    if (this.alert > 0.04 && this.police < 0) {
      this.police = 0.316;
      this.burst(256, 0.19, 0.35 * this.alert, -0.38);
    }
    if ((speed > 4 || this.alert > 0.03) && this.breath < 0) {
      this.breath = 0.66;
      this.burst(750, 0.52, 0.111 * Math.max(speed > 4 ? 0.48 : 0, this.alert));
    }
    if (wet && Math.random() < dt * 18)
      this.burst(4100, 0.1, wet * 0.036, Math.random() * 2 - 1);
  }
}
