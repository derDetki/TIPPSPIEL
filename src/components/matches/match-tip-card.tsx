import { saveTipAction, clearTipAction, finishMatchAction } from "@/app/actions/matches";
import { BoosterForm } from "@/components/matches/booster-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { TeamCrest } from "@/components/teams/team-crest";
import type { MatchWithTip } from "@/lib/matches/predictions";

function teamLabel(team: MatchWithTip["homeTeam"]) {
  return team.shortName || team.tla || team.name;
}

function formatKickoff(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function MatchTipCard({
  match,
  groupId,
  locale,
  boosterRemaining,
  isMinorUser,
  labels,
}: {
  match: MatchWithTip;
  groupId: string;
  locale: string;
  boosterRemaining: number;
  isMinorUser: boolean;
  labels: {
    open: string;
    closed: string;
    finished: string;
    yourTip: string;
    points: string;
    save: string;
    demoFinish: string;
    home: string;
    away: string;
    boost: string;
    boosted: string;
    boostLeft: string;
    beer: string;
    soda: string;
    candy: string;
    photo: string;
    photoHint: string;
    advance: string;
    knockout: string;
    clearTip: string;
    clearTipConfirm: string;
  };
}) {
  const statusLabel =
    match.status === "FINISHED"
      ? labels.finished
      : match.open
        ? labels.open
        : labels.closed;

  const boostOptions = isMinorUser
    ? [
        { value: "candy", label: labels.candy },
        { value: "photo", label: labels.photo },
      ]
    : [
        { value: "beer", label: labels.beer },
        { value: "soda", label: labels.soda },
      ];

  const advanceLabel = (teamId: string | null | undefined) => {
    if (!teamId) return null;
    if (teamId === match.homeTeam.id) return teamLabel(match.homeTeam);
    if (teamId === match.awayTeam.id) return teamLabel(match.awayTeam);
    return null;
  };

  return (
    <article
      id={`match-${match.id}`}
      className="rounded-lg border border-gold-500/15 bg-surface/60 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">
            MD {match.matchDay ?? "–"} · {formatKickoff(match.kickoff, locale)}
            {match.knockout ? (
              <span className="ml-2 text-gold-400">· {labels.knockout}</span>
            ) : null}
          </p>
          <h3 className="mt-2 flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
            <span className="inline-flex items-center gap-2">
              <TeamCrest
                teamName={match.homeTeam.name}
                crestUrl={match.homeTeam.crestUrl}
                size="lg"
              />
              {teamLabel(match.homeTeam)}
            </span>
            <span className="text-muted">vs</span>
            <span className="inline-flex items-center gap-2">
              <TeamCrest
                teamName={match.awayTeam.name}
                crestUrl={match.awayTeam.crestUrl}
                size="lg"
              />
              {teamLabel(match.awayTeam)}
            </span>
          </h3>
        </div>
        <span
          className={`rounded-md px-2 py-1 text-[11px] tracking-wide uppercase ${
            match.open
              ? "bg-gold-500/15 text-gold-400"
              : match.status === "FINISHED"
                ? "bg-success/15 text-success"
                : "bg-night-700 text-muted"
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {match.status === "FINISHED" ? (
        <div className="mt-3 flex items-center gap-3 font-mono text-2xl text-gold-400">
          <TeamCrest
            teamName={match.homeTeam.name}
            crestUrl={match.homeTeam.crestUrl}
            size="md"
          />
          <span>
            {match.homeScore} : {match.awayScore}
          </span>
          <TeamCrest
            teamName={match.awayTeam.name}
            crestUrl={match.awayTeam.crestUrl}
            size="md"
          />
        </div>
      ) : null}

      {match.tip ? (
        <p className="mt-2 text-sm text-silver-300">
          {labels.yourTip}:{" "}
          <span className="font-mono text-foreground">
            {match.tip.predictedHome}:{match.tip.predictedAway}
          </span>
          {match.tip.isBoosted ? (
            <span className="ml-2 text-gold-400">{labels.boosted}</span>
          ) : null}
          {match.knockout && match.tip.advanceTeamId ? (
            <span className="ml-2 text-silver-300">
              · {labels.advance}: {advanceLabel(match.tip.advanceTeamId)}
            </span>
          ) : null}
          {match.tip.pointsAwarded != null ? (
            <span className="ml-2 text-gold-400">
              · {labels.points}: {match.tip.pointsAwarded}
            </span>
          ) : null}
        </p>
      ) : null}

      {match.open ? (
        <form
          action={saveTipAction}
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="groupId" value={groupId} />
          <input type="hidden" name="matchId" value={match.id} />
          <label className="space-y-1">
            <span className="flex items-center gap-1.5 text-[11px] tracking-wide text-muted uppercase">
              <TeamCrest
                teamName={match.homeTeam.name}
                crestUrl={match.homeTeam.crestUrl}
                size="sm"
              />
              {labels.home}
            </span>
            <input
              name="predictedHome"
              type="number"
              min={0}
              max={20}
              required
              defaultValue={match.tip?.predictedHome ?? 0}
              className="w-16 rounded-md border border-gold-500/20 bg-night-800 px-2 py-2 text-center font-mono text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
          </label>
          <span className="pb-2 text-muted">:</span>
          <label className="space-y-1">
            <span className="flex items-center gap-1.5 text-[11px] tracking-wide text-muted uppercase">
              <TeamCrest
                teamName={match.awayTeam.name}
                crestUrl={match.awayTeam.crestUrl}
                size="sm"
              />
              {labels.away}
            </span>
            <input
              name="predictedAway"
              type="number"
              min={0}
              max={20}
              required
              defaultValue={match.tip?.predictedAway ?? 0}
              className="w-16 rounded-md border border-gold-500/20 bg-night-800 px-2 py-2 text-center font-mono text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
          </label>
          {match.knockout ? (
            <label className="space-y-1">
              <span className="block text-[11px] tracking-wide text-muted uppercase">
                {labels.advance}
              </span>
              <select
                name="advanceTeamId"
                defaultValue={match.tip?.advanceTeamId ?? match.homeTeam.id}
                className="rounded-md border border-gold-500/20 bg-night-800 px-2 py-2 text-sm"
              >
                <option value={match.homeTeam.id}>
                  {teamLabel(match.homeTeam)}
                </option>
                <option value={match.awayTeam.id}>
                  {teamLabel(match.awayTeam)}
                </option>
              </select>
            </label>
          ) : null}
          <button
            type="submit"
            className="min-h-10 rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950 hover:bg-gold-400"
          >
            {labels.save}
          </button>
        </form>
      ) : null}

      {match.open && match.tip ? (
        <form action={clearTipAction} className="mt-2">
          <input type="hidden" name="groupId" value={groupId} />
          <input type="hidden" name="matchId" value={match.id} />
          <ConfirmButton
            confirmMessage={labels.clearTipConfirm}
            className="text-xs text-danger hover:underline"
          >
            {labels.clearTip}
          </ConfirmButton>
        </form>
      ) : null}

      {match.open &&
      match.tip &&
      !match.tip.isBoosted &&
      boosterRemaining > 0 ? (
        <BoosterForm
          matchId={match.id}
          options={boostOptions}
          defaultType={boostOptions[0]!.value}
          boostLabel={labels.boost}
          photoLabel={labels.photo}
          photoHint={labels.photoHint}
          boostLeftLabel={labels.boostLeft}
          remaining={boosterRemaining}
        />
      ) : null}

      {match.status !== "FINISHED" ? (
        <form
          action={finishMatchAction}
          className="mt-3 flex flex-wrap items-end gap-2 border-t border-gold-500/10 pt-3"
        >
          <input type="hidden" name="matchId" value={match.id} />
          <input
            name="homeScore"
            type="number"
            min={0}
            max={20}
            defaultValue={2}
            className="w-14 rounded-md border border-gold-500/20 bg-night-800 px-2 py-1.5 text-center font-mono text-xs"
          />
          <span className="text-xs text-muted">:</span>
          <input
            name="awayScore"
            type="number"
            min={0}
            max={20}
            defaultValue={1}
            className="w-14 rounded-md border border-gold-500/20 bg-night-800 px-2 py-1.5 text-center font-mono text-xs"
          />
          <button
            type="submit"
            className="rounded-md border border-gold-500/25 px-3 py-1.5 text-xs text-muted hover:text-gold-400"
          >
            {labels.demoFinish}
          </button>
        </form>
      ) : null}
    </article>
  );
}
