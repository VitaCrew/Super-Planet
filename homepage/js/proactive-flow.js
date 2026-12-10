const prepLeadMinutes = 15;

export const meetingInputs = [
  { source: 'calendar', meetingId: 'budget-review', at: 490, previousStart: 540, start: 510 },
  { source: 'agenda', meetingId: 'budget-review', at: 491, decisions: 2 },
];

export function initialMeetingBrief() {
  return { phase: 'waiting', calendar: null, agenda: null, followUp: null, delivered: false };
}

export function applyMeetingSignal(state, input) {
  if (state.followUp || (input.source !== 'calendar' && input.source !== 'agenda')) return state;
  const next = { ...state, [input.source]: input };
  const { calendar, agenda } = next;
  if (!calendar || calendar.start >= calendar.previousStart) return next;
  next.phase = 'rescheduled';
  if (!agenda || agenda.meetingId !== calendar.meetingId || agenda.decisions < 1) return next;

  const at = Math.max(calendar.at, agenda.at, calendar.start - prepLeadMinutes);
  if (at >= calendar.start) return next;
  return {
    ...next,
    phase: 'queued',
    followUp: { at, cancelledAt: calendar.previousStart - prepLeadMinutes, start: calendar.start, decisions: agenda.decisions },
  };
}
