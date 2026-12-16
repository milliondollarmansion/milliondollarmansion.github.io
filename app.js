const audio = document.getElementById('audio');
const track = document.querySelector('.track');
const playBtn = document.getElementById('playBtn');
const muteBtn = document.getElementById('muteBtn');
const seek = document.getElementById('seek');
const curTime = document.getElementById('curTime');
const durTime = document.getElementById('durTime');
const bgVideo = document.getElementById('bgVideo');

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

let seeking = false;
let userPaused = false;
let autoMuted = false;

const paint = () => {
  const d = audio.duration || 0;
  const p = d ? (audio.currentTime / d) * 100 : 0;
  seek.style.setProperty('--p', `${p}%`);
  if (!seeking) seek.value = Math.round(p * 10);
};

const syncMute = () => {
  track.classList.toggle('is-muted', audio.muted);
  muteBtn.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
};

const tryPlay = () => {
  if (userPaused || !audio.paused) return;
  audio.play().catch((err) => {
    if (err.name === 'NotAllowedError' && !autoMuted) {
      autoMuted = true;
      audio.muted = true;
      syncMute();
      audio.play().catch(() => {});
    }
  });
};

playBtn.addEventListener('click', () => {
  if (audio.paused) {
    userPaused = false;
    audio.play().catch(() => {});
  } else {
    userPaused = true;
    audio.pause();
  }
});

muteBtn.addEventListener('click', () => {
  autoMuted = false;
  audio.muted = !audio.muted;
  syncMute();
});

audio.addEventListener('play', () => {
  track.classList.add('is-playing');
  playBtn.setAttribute('aria-label', 'Pause');
});

audio.addEventListener('pause', () => {
  track.classList.remove('is-playing');
  playBtn.setAttribute('aria-label', 'Play');
});

audio.addEventListener('loadedmetadata', () => {
  durTime.textContent = fmt(audio.duration);
  paint();
});

audio.addEventListener('timeupdate', () => {
  if (seeking) return;
  curTime.textContent = fmt(audio.currentTime);
  paint();
});

audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  curTime.textContent = fmt(0);
  paint();
});

seek.addEventListener('input', () => {
  seeking = true;
  const p = Number(seek.value) / 10;
  seek.style.setProperty('--p', `${p}%`);
  curTime.textContent = fmt((p / 100) * (audio.duration || 0));
});

const commitSeek = () => {
  if (!seeking) return;
  seeking = false;
  if (audio.duration) audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
  curTime.textContent = fmt(audio.currentTime);
};

seek.addEventListener('change', commitSeek);
seek.addEventListener('pointerup', commitSeek);
seek.addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) commitSeek();
});

tryPlay();

const onGesture = (e) => {
  if (autoMuted && audio.muted) {
    autoMuted = false;
    audio.muted = false;
    syncMute();
  }
  if (userPaused || !audio.paused) return;
  if (e.target && e.target.closest && e.target.closest('#playBtn, #muteBtn')) return;
  tryPlay();
};

['pointerdown', 'keydown', 'touchstart', 'click', 'scroll', 'mousemove', 'wheel'].forEach((type) =>
  window.addEventListener(type, onGesture, { passive: true, capture: true })
);

audio.addEventListener('canplay', tryPlay);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tryPlay();
});

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) bgVideo.pause();
