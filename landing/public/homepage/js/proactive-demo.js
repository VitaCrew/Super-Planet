import { applyMeetingSignal, initialMeetingBrief, meetingInputs } from './proactive-flow.js?v=2';
import { createRoutes } from './proactive-routes.js?v=2';

const demo = document.querySelector('#proactive-demo');
const slots = Object.fromEntries([...demo.querySelectorAll('*')].flatMap((element) =>
  [...element.attributes]
    .filter(({ name }) => name.startsWith('data-demo-') && name !== 'data-demo-state')
    .map(({ name }) => [name.slice('data-demo-'.length), element]),
));
const phases = [...demo.querySelectorAll('[data-demo-state]')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const routes = createRoutes(demo, reduceMotion);
const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const textClock = (minutes) => clock(minutes).replace(/^0/, '');
const scheduledMeeting = meetingInputs.find(({ source }) => source === 'calendar');
const sourceUpdates = new Map();
let activeRun;
let playedInView = false;
let state = initialMeetingBrief();

function render() {
  const { calendar, agenda, followUp, delivered, phase } = state;
  const calendarUpdate = sourceUpdates.get('calendar');
  const agendaUpdate = sourceUpdates.get('agenda');
  const time = delivered ? followUp.at : Math.max(480, calendarUpdate?.at ?? 0, agendaUpdate?.at ?? 0);
  demo.dataset.phase = delivered ? 'delivered' : phase;
  slots['phone-time'].dateTime = slots['phone-time'].textContent = clock(time);

  slots.calendar.toggleAttribute('data-ready', Boolean(calendarUpdate));
  slots.agenda.toggleAttribute('data-ready', Boolean(agendaUpdate));
  slots['calendar-event'].textContent = calendarUpdate
    ? `${textClock(calendarUpdate.previousStart)} → ${textClock(calendarUpdate.start)} · Budget review`
    : `${textClock(scheduledMeeting.previousStart)} · Budget review`;
  slots['calendar-detail'].textContent = calendarUpdate ? `${clock(calendarUpdate.at)} · Invite updated` : 'Original start time';
  slots['agenda-event'].textContent = agendaUpdate ? 'Updated agenda · Budget review' : 'Waiting for the updated agenda';
  slots['agenda-detail'].textContent = agendaUpdate ? `${clock(agendaUpdate.at)} · ${agendaUpdate.decisions} decisions to make` : '';

  for (const item of phases) {
    if (item.dataset.demoState === phase) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  }
  const received = Number(Boolean(calendar)) + Number(Boolean(agenda));
  slots.merge.dataset.arrivals = String(received);
  slots.merged.textContent = `${received} of 2 updates received`;
  slots['reminder-time'].textContent = followUp ? clock(followUp.cancelledAt) : '08:45';
  slots['reminder-status'].textContent = followUp ? 'Cancelled' : 'Scheduled';
  slots['rule-result'].textContent = followUp ? `Revised brief · ${clock(followUp.at)}` : 'Waiting for the meeting update and agenda';
  slots.push.hidden = !delivered;
  slots['notification-time'].textContent = delivered ? 'now' : '';
  if (delivered) slots['notification-time'].dateTime = clock(followUp.at);
  else slots['notification-time'].removeAttribute('datetime');
  slots['message-title'].textContent = delivered ? `Your meeting moved to ${textClock(followUp.start)}.` : '';
  slots.message.textContent = delivered ? 'I pulled the two decisions you’ll need to make.' : '';
}

function wait(duration, signal) {
  if (reduceMotion.matches) return Promise.resolve(!signal.aborted);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve(true);
    }, duration);
    function abort() {
      clearTimeout(timer);
      resolve(false);
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

function reset() {
  state = initialMeetingBrief();
  sourceUpdates.clear();
  routes.reset();
  render();
}

async function play() {
  activeRun = new AbortController();
  const { signal } = activeRun;
  reset();
  slots.announcement.textContent = '';

  for (const input of meetingInputs) {
    if (!await wait(420, signal)) return;
    sourceUpdates.set(input.source, input);
    render();
    if (!await routes.send(input.source, 1320, signal)) return;
    state = applyMeetingSignal(state, input);
    render();
  }

  if (state.followUp) {
    if (!await routes.send('merge', 1000, signal)) return;
    if (!await routes.send('notification', 1350, signal)) return;
    state = { ...state, delivered: true };
    render();
  }
  activeRun = null;
  slots.announcement.textContent = state.delivered
    ? 'Claude sent the revised meeting brief. The previous reminder was cancelled.'
    : 'Demo complete.';
}

const autoplay = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    activeRun?.abort();
    activeRun = null;
    playedInView = false;
  } else if (!playedInView && entry.intersectionRatio >= 0.25) {
    playedInView = true;
    play();
  }
}, { threshold: [0, 0.25] });

autoplay.observe(demo.querySelector('.proactive-layout'));
render();
