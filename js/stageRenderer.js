export class StreetStageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.notes = [];
  }

  spawnNote(x, y, color = '#fde047', symbol = '♪') {
    this.notes.push({
      x: x + (Math.random() * 24 - 12),
      y,
      vx: Math.random() * 26 - 13,
      vy: -(38 + Math.random() * 34),
      color,
      symbol,
      life: 1.15,
      maxLife: 1.15
    });
  }

  render(dt, state, pulses, mix) {
    this.time += dt;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const isChorus = state.section === 'chorus';

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. Twilight Taiwan Harbor Backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65);
    sky.addColorStop(0, '#0e1026');
    sky.addColorStop(0.55, isChorus ? '#32184a' : '#1b1d3d');
    sky.addColorStop(1, '#3d2542');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Twinkling harbor skyline lights in distance
    ctx.fillStyle = '#090a19';
    ctx.fillRect(0, H * 0.48, W, H * 0.2);
    for (let i = 0; i < 28; i++) {
      const lx = (i * 29 + 12) % W;
      const ly = H * 0.50 + (i % 4) * 9;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(253,224,71,0.55)' : 'rgba(56,189,248,0.45)';
      ctx.fillRect(lx, ly, 4, 4);
    }

    // 2. Warm Fairy String Lights arched across the street stage!
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(W / 2, 76, W, 34);
    ctx.stroke();

    const bulbCount = 13;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const bx = t * W;
      const by = 34 + Math.sin(t * Math.PI) * 21;
      const glow = 0.65 + 0.35 * Math.sin(this.time * 4 + i);
      const col = isChorus && i % 2 === 0 ? '#ff5e8e' : '#fde047';
      ctx.save();
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12 * glow;
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Stage Neon Chord Signboard (Center Top!)
    const signColor = state.chordColor || '#fbbf24';
    ctx.save();
    ctx.fillStyle = 'rgba(10, 10, 24, 0.84)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 124, 18, 248, 56, 14);
    ctx.fill();
    ctx.strokeStyle = signColor;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = signColor;
    ctx.shadowBlur = isChorus ? 16 : 8;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.chordLabel || 'C', W / 2 - 42, 54);

    ctx.fillStyle = signColor;
    ctx.font = '800 12px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.chordRoman || 'I', W / 2 + 12, 40);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Noto Sans TC", sans-serif';
    ctx.fillText(state.chordRole || '主和弦', W / 2 + 12, 58);
    ctx.restore();

    // 4. Wooden Harbor Deck Stage Floor
    const deck = ctx.createLinearGradient(0, H * 0.66, 0, H);
    deck.addColorStop(0, '#3a2216');
    deck.addColorStop(1, '#180e0a');
    ctx.fillStyle = deck;
    ctx.fillRect(0, H * 0.66, W, H * 0.34);
    ctx.fillStyle = signColor;
    ctx.fillRect(0, H * 0.66, W, 3);

    // 5. Four Animated Street Musicians!
    const members = [
      { id: 'guitar', x: W * 0.18, y: H * 0.68, emoji: '🎸', label: '木吉他', color: '#f59e0b', pulse: pulses.guitar, on: mix.guitar },
      { id: 'bass',   x: W * 0.39, y: H * 0.68, emoji: '🎸', label: '貝斯手', color: '#38bdf8', pulse: pulses.bass,   on: mix.bass },
      { id: 'drums',  x: W * 0.61, y: H * 0.67, emoji: '🥁', label: '爵士鼓', color: '#fb7185', pulse: pulses.drums,  on: mix.drums },
      { id: 'keys',   x: W * 0.82, y: H * 0.68, emoji: '🎹', label: '電鋼琴', color: '#34d399', pulse: pulses.keys,   on: mix.keys }
    ];

    for (const m of members) {
      this.drawMusician(ctx, m, state.isPlaying, isChorus);
    }

    // 6. Floating Musical Notes
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.life -= dt;
      if (n.life <= 0) {
        this.notes.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, n.life / n.maxLife);
      ctx.fillStyle = n.color;
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.symbol, n.x, n.y);
      ctx.restore();
    }

    // 7. Swaying Audience Silhouettes + 8-Step Beat Bar along bottom
    this.drawAudienceAndBeatBar(ctx, W, H, state, isChorus, signColor);

    ctx.restore();
  }

  drawMusician(ctx, m, isPlaying, isChorus) {
    const bounce = m.on && isPlaying ? m.pulse * (isChorus ? 13 : 8) + Math.abs(Math.sin(this.time * 6 + m.x)) * 2.5 : 0;
    const x = m.x;
    const y = m.y - bounce;

    ctx.save();
    ctx.globalAlpha = m.on ? 1 : 0.3;

    // Spotlight cone when playing!
    if (m.on && m.pulse > 0.15) {
      const cone = ctx.createRadialGradient(x, y - 24, 6, x, y - 16, 62);
      cone.addColorStop(0, m.color + '55');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(x, y - 20, 62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floor shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(x, m.y + 8, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stylized character body
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.roundRect(x - 18, y - 34, 36, 36, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Head + happy headphones/hat look
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(x, y - 47, 14, 0, Math.PI * 2);
    ctx.fill();

    // Cute smiling face
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(x - 4.5, y - 48, 2, 0, Math.PI * 2);
    ctx.arc(x + 4.5, y - 48, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y - 45, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Instrument icon badge in front
    ctx.save();
    ctx.translate(x, y - 15);
    ctx.rotate(m.pulse * 0.22 * (m.id === 'drums' ? -1 : 1));
    ctx.font = '26px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.emoji, 0, 0);
    ctx.restore();

    // Nameplate under musician
    ctx.fillStyle = 'rgba(9, 10, 25, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x - 28, m.y + 13, 56, 18, 999);
    ctx.fill();
    ctx.fillStyle = m.on ? '#fef08a' : '#64748b';
    ctx.font = '800 10px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.on ? m.label : '靜音', x, m.y + 25);

    ctx.restore();
  }

  drawAudienceAndBeatBar(ctx, W, H, state, isChorus, signColor) {
    // 8-step glowing beat indicator dots
    const totalW = 240;
    const sx = (W - totalW) / 2;
    const by = H - 18;
    for (let i = 0; i < 8; i++) {
      const active = state.isPlaying && state.stepInBar === i;
      ctx.fillStyle = active ? signColor : i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(sx + i * (totalW / 7), by, active ? 6.5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle crowd heads swaying on left/right bottom edges
    ctx.fillStyle = 'rgba(8, 7, 18, 0.78)';
    for (let i = 0; i < 12; i++) {
      const cx = i < 6 ? 18 + i * 26 : W - 18 - (i - 6) * 26;
      const sway = state.isPlaying ? Math.sin(this.time * (isChorus ? 10 : 5) + i) * (isChorus ? 5 : 2) : 0;
      ctx.beginPath();
      ctx.arc(cx, H - 4 - Math.abs(sway), 11, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }
}
