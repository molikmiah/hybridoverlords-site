    // =========================================================================
    // DECOR: ANIMATED CYAN-TO-EMERALD DUAL SINE WAVEFORM + PARTICLE CANVAS
    // =========================================================================
    (function () {
      const canvas = document.getElementById('bg-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let width, height, particles = [];

      function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      }
      window.addEventListener('resize', resize);
      resize();

      for (let i = 0; i < 45; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.6 + 0.4,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          cyan: Math.random() > 0.5
        });
      }

      let phase = 0;
      function animate() {
        ctx.clearRect(0, 0, width, height);
        phase += 0.015;

        // Subtle ambient radial glow behind hero
        const glow = ctx.createRadialGradient(width / 2, height * 0.35, 10, width / 2, height * 0.35, width * 0.45);
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.07)');
        glow.addColorStop(0.5, 'rgba(52, 211, 153, 0.03)');
        glow.addColorStop(1, 'rgba(6, 8, 11, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        // Draw 3 layered synth harmonic waves
        for (let w = 0; w < 3; w++) {
          ctx.beginPath();
          const grad = ctx.createLinearGradient(0, 0, width, 0);
          grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          grad.addColorStop(0.3, w === 0 ? 'rgba(34, 211, 238, 0.22)' : 'rgba(52, 211, 153, 0.14)');
          grad.addColorStop(0.7, 'rgba(52, 211, 153, 0.22)');
          grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = w === 0 ? 1.5 : 1;

          for (let x = 0; x <= width; x += 8) {
            const y =
              height * 0.48 +
              Math.sin(x * 0.004 + phase + w * 1.2) * (28 + w * 10) +
              Math.cos(x * 0.009 - phase * 1.3) * 12;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Draw drifting studio dust particles
        particles.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.cyan ? 'rgba(34, 211, 238, 0.35)' : 'rgba(52, 211, 153, 0.35)';
          ctx.fill();
        });

        requestAnimationFrame(animate);
      }
      animate();
    })();

    // =========================================================================
    // DECOR: MINI SPECTRUM VISUALIZER BARS (only where #mini-spectrum exists)
    // =========================================================================
    (function () {
      const spectrum = document.getElementById('mini-spectrum');
      if (!spectrum) return;
      const barCount = 28;
      for (let i = 0; i < barCount; i++) {
        const bar = document.createElement('div');
        const isCyan = i < barCount / 2;
        bar.className = `flex-1 rounded-t ${isCyan ? 'bg-cyan-400/70' : 'bg-emerald-400/70'}`;
        bar.style.height = `${20 + Math.random() * 75}%`;
        bar.style.transition = 'height 0.18s ease';
        spectrum.appendChild(bar);
      }
      setInterval(() => {
        Array.from(spectrum.children).forEach((bar, idx) => {
          const wave = Math.sin(Date.now() / 220 + idx * 0.45) * 35 + 45;
          const jitter = Math.random() * 20;
          bar.style.height = `${Math.min(95, Math.max(12, wave + jitter))}%`;
        });
      }, 180);
    })();
