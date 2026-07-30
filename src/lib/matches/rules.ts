export function canTipMatch(
  match: {
    kickoff: Date;
    status: string;
  },
  now = new Date(),
) {
  if (
    match.status === "FINISHED" ||
    match.status === "IN_PLAY" ||
    match.status === "PAUSED" ||
    match.status === "CANCELLED"
  ) {
    return false;
  }
  return match.kickoff.getTime() > now.getTime();
}
