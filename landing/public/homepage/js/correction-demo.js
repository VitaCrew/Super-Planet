const demo = document.querySelector('[data-correction-stage]');

const stages = ['initial', 'record', 'rule', 'applied'];
const cues = [
  { stage: 'record', at: 650 },
  { stage: 'rule', at: 1620 },
  { stage: 'applied', at: 2670 },
];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const states = [...demo.querySelectorAll('[data-correction-from], [data-correction-until]')];
const announcement = demo.querySelector('[role="status"]');
let timers = [];
let playedInView = false;

function render(stage) {
  const index = stages.indexOf(stage);
  demo.dataset.correctionStage = stage;
  for (const element of states) {
    const { correctionFrom, correctionUntil } = element.dataset;
    const start = correctionFrom ? stages.indexOf(correctionFrom) : 0;
    const end = correctionUntil ? stages.indexOf(correctionUntil) : stages.length;
    element.hidden = index < start || index >= end;
  }
  announcement.textContent = stage === 'applied'
    ? 'Claude updated its meeting prep rule. The next brief arrived at 09:00, 15 minutes earlier than the old rule.'
    : '';
}

function clearPlayback() {
  timers.forEach((timer) => clearTimeout(timer));
  timers = [];
}

function play() {
  clearPlayback();
  if (motion.matches) {
    render('applied');
    return;
  }
  render('initial');
  timers = cues.map(({ stage, at }) => setTimeout(() => {
    if (motion.matches) {
      clearPlayback();
      render('applied');
      return;
    }
    render(stage);
  }, at));
}

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    clearPlayback();
    playedInView = false;
  } else if (entry.intersectionRatio >= 0.3 && !playedInView) {
    playedInView = true;
    play();
  }
}, { threshold: [0, 0.3] });

if (!motion.matches) render('initial');
observer.observe(demo);
