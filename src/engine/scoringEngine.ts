import {
  Delivery,
  DeliveryInput,
  DismissalInfo,
  InningsState,
  Match,
  MatchConfig,
  MatchResult,
  OverSummary,
  Partnership,
  Team,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calculateStrikeRate(runs: number, balls: number): number {
  if (balls <= 0) return 0;
  return Number(((runs / balls) * 100).toFixed(2));
}

export function calculateEconomy(runsConceded: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  const oversDecimal = legalBalls / 6;
  return Number((runsConceded / oversDecimal).toFixed(2));
}

export function calculateCurrentRunRate(totalRuns: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number((totalRuns / (legalBalls / 6)).toFixed(2));
}

export function calculateRequiredRunRate(runsNeeded: number, ballsRemaining: number): number {
  if (runsNeeded <= 0) return 0;
  if (ballsRemaining <= 0) return 99.99;
  return Number((runsNeeded / (ballsRemaining / 6)).toFixed(2));
}

export function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function createInitialInningsState(
  inningsNumber: 1 | 2,
  battingTeam: Team,
  bowlingTeam: Team,
  target?: number
): InningsState {
  const batsmenStats: InningsState['batsmenStats'] = {};
  battingTeam.players.forEach((p, index) => {
    batsmenStats[p.id] = {
      playerId: p.id,
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: 0,
      isOut: false,
      battingOrder: index + 1,
    };
  });

  const bowlerStats: InningsState['bowlerStats'] = {};
  bowlingTeam.players.forEach((p) => {
    bowlerStats[p.id] = {
      playerId: p.id,
      name: p.name,
      legalBalls: 0,
      oversFormatted: '0.0',
      maidens: 0,
      runsConceded: 0,
      wickets: 0,
      economy: 0,
      wides: 0,
      noBalls: 0,
    };
  });

  return {
    inningsNumber,
    battingTeamId: battingTeam.id,
    battingTeamName: battingTeam.name,
    bowlingTeamId: bowlingTeam.id,
    bowlingTeamName: bowlingTeam.name,
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    target,
    currentStrikerId: null,
    currentNonStrikerId: null,
    currentBowlerId: null,
    previousBowlerId: null,
    batsmenStats,
    bowlerStats,
    deliveries: [],
    overs: [],
    fallOfWickets: [],
    partnerships: [],
    currentPartnership: {
      partnershipNumber: 1,
      batsman1Id: '',
      batsman1Name: '',
      batsman2Id: '',
      batsman2Name: '',
      runs: 0,
      balls: 0,
    },
    extras: {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      total: 0,
    },
    isCompleted: false,
  };
}

export function swapStrike(innings: InningsState): InningsState {
  return {
    ...innings,
    currentStrikerId: innings.currentNonStrikerId,
    currentNonStrikerId: innings.currentStrikerId,
  };
}

export function isBowlerEligible(
  candidateBowlerId: string,
  currentInnings: InningsState,
  bowlingTeam: Team,
  matchConfig: MatchConfig
): { eligible: boolean; reason?: string } {
  // Prevent batting team player
  const isInBowlingTeam = bowlingTeam.players.some((p) => p.id === candidateBowlerId);
  if (!isInBowlingTeam) {
    return { eligible: false, reason: 'Player does not belong to bowling team' };
  }

  // Prevent consecutive overs if team has more than 1 available bowler
  if (
    currentInnings.previousBowlerId === candidateBowlerId &&
    bowlingTeam.players.length > 1
  ) {
    return { eligible: false, reason: 'Cannot bowl consecutive overs' };
  }

  // Check max overs per bowler restriction if configured
  const maxOvers =
    matchConfig.maxOversPerBowler ?? Math.ceil(matchConfig.overs / 5);
  const bowler = currentInnings.bowlerStats[candidateBowlerId];
  if (bowler && Math.floor(bowler.legalBalls / 6) >= maxOvers) {
    return {
      eligible: false,
      reason: `Maximum overs limit reached (${maxOvers} overs)`,
    };
  }

  return { eligible: true };
}

export function processDelivery(
  currentState: InningsState,
  input: DeliveryInput,
  matchConfig: MatchConfig
): {
  nextState: InningsState;
  overCompleted: boolean;
  inningsCompleted: boolean;
} {
  if (currentState.isCompleted) {
    return { nextState: currentState, overCompleted: false, inningsCompleted: true };
  }

  const strikerId = currentState.currentStrikerId;
  const nonStrikerId = currentState.currentNonStrikerId;
  const bowlerId = currentState.currentBowlerId;

  if (!strikerId || !nonStrikerId || !bowlerId) {
    throw new Error('Striker, Non-striker, and Bowler must be set before delivering a ball');
  }

  // Deep clone collections
  const batsmenStats = { ...currentState.batsmenStats };
  const bowlerStats = { ...currentState.bowlerStats };
  const extras = { ...currentState.extras };
  const deliveries = [...currentState.deliveries];
  const fallOfWickets = [...currentState.fallOfWickets];
  const partnerships = [...currentState.partnerships];
  let currentPartnership = { ...currentState.currentPartnership };

  const striker = { ...batsmenStats[strikerId] };
  const nonStriker = { ...batsmenStats[nonStrikerId] };
  const bowler = { ...bowlerStats[bowlerId] };

  const isLegal = input.extraType !== 'WIDE' && input.extraType !== 'NO_BALL';
  const runsOffBat = input.runsScored;
  const extraRuns = input.extraRuns;
  const deliveryTotalRuns = runsOffBat + extraRuns;

  const newTotalRuns = currentState.totalRuns + deliveryTotalRuns;
  let newLegalBalls = currentState.legalBalls + (isLegal ? 1 : 0);
  let newWickets = currentState.wickets;

  // 1. Extras Tracking
  if (input.extraType === 'WIDE') {
    extras.wides += extraRuns;
    extras.total += extraRuns;
  } else if (input.extraType === 'NO_BALL') {
    extras.noBalls += extraRuns;
    extras.total += extraRuns;
  } else if (input.extraType === 'BYE') {
    extras.byes += extraRuns;
    extras.total += extraRuns;
  } else if (input.extraType === 'LEG_BYE') {
    extras.legByes += extraRuns;
    extras.total += extraRuns;
  }

  // 2. Batsman Stats Tracking
  // Legal delivery OR No Ball where ball is faced:
  if (isLegal || input.extraType === 'NO_BALL') {
    striker.balls += 1;
  }
  striker.runs += runsOffBat;
  if (runsOffBat === 4) striker.fours += 1;
  if (runsOffBat === 6) striker.sixes += 1;
  striker.strikeRate = calculateStrikeRate(striker.runs, striker.balls);
  batsmenStats[strikerId] = striker;

  // 3. Bowler Stats Tracking
  if (isLegal) {
    bowler.legalBalls += 1;
    bowler.oversFormatted = formatOvers(bowler.legalBalls);
  }
  // Runs charged to bowler: runs scored off bat + wides + no-ball extras (byes and leg byes are NOT charged)
  let runsChargedToBowler = runsOffBat;
  if (input.extraType === 'WIDE') {
    runsChargedToBowler += extraRuns;
    bowler.wides += extraRuns;
  } else if (input.extraType === 'NO_BALL') {
    runsChargedToBowler += extraRuns;
    bowler.noBalls += extraRuns;
  }
  bowler.runsConceded += runsChargedToBowler;

  // 4. Wicket Handling
  let isWicketDelivery = false;
  let wicketInfo: DismissalInfo | null = input.wicket || null;

  if (wicketInfo) {
    const isRetiredHurt = wicketInfo.type === 'RETIRED_HURT';
    isWicketDelivery = !isRetiredHurt;
    if (!isRetiredHurt) {
      newWickets += 1;
    }

    // Credit bowler if applicable
    const bowlerCreditedTypes = ['BOWLED', 'CAUGHT', 'LBW', 'STUMPED', 'HIT_WICKET'];
    if (bowlerCreditedTypes.includes(wicketInfo.type)) {
      bowler.wickets += 1;
    }

    // Mark dismissed/retired batsman
    const dismissedId = wicketInfo.dismissedPlayerId;
    if (batsmenStats[dismissedId]) {
      batsmenStats[dismissedId] = {
        ...batsmenStats[dismissedId],
        isOut: !isRetiredHurt,
        dismissal: wicketInfo,
      };
    }

    // Record Fall of Wicket only for actual dismissals
    if (!isRetiredHurt) {
      fallOfWickets.push({
        wicketNumber: newWickets,
        score: newTotalRuns,
        batsmanId: dismissedId,
        batsmanName: wicketInfo.dismissedPlayerName,
        over: formatOvers(newLegalBalls),
      });
    }

    // Record Partnership
    currentPartnership.runs += deliveryTotalRuns;
    if (isLegal) currentPartnership.balls += 1;
    partnerships.push({ ...currentPartnership });

    // Reset current partnership for incoming batsman
    currentPartnership = {
      partnershipNumber: partnerships.length + 1,
      batsman1Id: dismissedId === strikerId ? input.newBatsmanId || '' : strikerId,
      batsman1Name:
        dismissedId === strikerId
          ? batsmenStats[input.newBatsmanId || '']?.name || ''
          : striker.name,
      batsman2Id: dismissedId === nonStrikerId ? input.newBatsmanId || '' : nonStrikerId,
      batsman2Name:
        dismissedId === nonStrikerId
          ? batsmenStats[input.newBatsmanId || '']?.name || ''
          : nonStriker.name,
      runs: 0,
      balls: 0,
    };
  } else {
    // Normal partnership increment
    currentPartnership.runs += deliveryTotalRuns;
    if (isLegal) currentPartnership.balls += 1;
  }

  bowler.economy = calculateEconomy(bowler.runsConceded, bowler.legalBalls);
  bowlerStats[bowlerId] = bowler;

  // 5. Commentary Construction
  let eventText = '';
  if (wicketInfo) {
    if (wicketInfo.type === 'RETIRED_HURT') {
      eventText = `${wicketInfo.dismissedPlayerName} retired hurt`;
    } else if (input.extraType === 'NO_BALL') {
      eventText = `NO BALL + OUT! ${wicketInfo.dismissedPlayerName} ${wicketInfo.text}${runsOffBat > 0 ? ` (${runsOffBat} runs completed)` : ''}`;
    } else if (input.extraType === 'WIDE') {
      eventText = `WIDE + OUT! ${wicketInfo.dismissedPlayerName} ${wicketInfo.text}`;
    } else {
      eventText = `OUT! ${wicketInfo.dismissedPlayerName} ${wicketInfo.text}`;
    }
  } else if (input.extraType === 'WIDE') {
    eventText = extraRuns > 1 ? `Wide + ${extraRuns - 1} run(s)` : 'Wide';
  } else if (input.extraType === 'NO_BALL') {
    eventText = runsOffBat > 0 ? `No Ball + ${runsOffBat} run(s)` : 'No Ball';
  } else if (input.extraType === 'BYE') {
    eventText = `Bye (${extraRuns} run${extraRuns > 1 ? 's' : ''})`;
  } else if (input.extraType === 'LEG_BYE') {
    eventText = `Leg Bye (${extraRuns} run${extraRuns > 1 ? 's' : ''})`;
  } else if (runsOffBat === 0) {
    eventText = 'Dot ball';
  } else if (runsOffBat === 4) {
    eventText = 'FOUR runs!';
  } else if (runsOffBat === 6) {
    eventText = 'SIX runs!';
  } else {
    eventText = `${runsOffBat} run${runsOffBat > 1 ? 's' : ''}`;
  }

  const ballInOver = isLegal ? ((newLegalBalls - 1) % 6) + 1 : (currentState.legalBalls % 6);
  const overIndex = Math.floor((newLegalBalls - (isLegal ? 1 : 0)) / 6);
  const displayOver = `${overIndex}.${ballInOver}${!isLegal ? ` (${input.extraType === 'WIDE' ? 'wd' : 'nb'})` : ''}`;

  const deliveryRecord: Delivery = {
    id: generateId(),
    deliveryIndex: deliveries.length + 1,
    inningsNumber: currentState.inningsNumber,
    overIndex,
    ballInOver,
    displayOver,
    bowlerId,
    bowlerName: bowler.name,
    strikerId,
    strikerName: striker.name,
    nonStrikerId,
    nonStrikerName: nonStriker.name,
    runsScored: runsOffBat,
    extraType: input.extraType,
    extraRuns,
    totalRuns: deliveryTotalRuns,
    isLegal,
    isBoundaryFour: runsOffBat === 4 && isLegal,
    isBoundarySix: runsOffBat === 6 && isLegal,
    wicket: wicketInfo,
    commentary: input.customCommentary || `${bowler.name} to ${striker.name} — ${eventText}`,
    timestamp: Date.now(),
  };

  deliveries.push(deliveryRecord);

  // 6. Strike Rotation Calculation
  let nextStrikerId = strikerId;
  let nextNonStrikerId = nonStrikerId;

  // If wicket fell, place the incoming batsman
  if (wicketInfo) {
    const dismissedId = wicketInfo.dismissedPlayerId;
    const newBatId = input.newBatsmanId || null;
    if (dismissedId === strikerId) {
      nextStrikerId = newBatId || '';
    } else {
      nextNonStrikerId = newBatId || '';
    }

    // For run outs with completed runs
    if (wicketInfo.type === 'RUN_OUT' && (wicketInfo.runsCompletedBeforeOut || 0) % 2 === 1) {
      // Crossed on the run before dismissal
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;
    }
  } else {
    // Normal physical runs rotated
    let runsRan = 0;
    if (input.extraType === 'WIDE') {
      // Wide of 1 = 0 physical runs. Wide of 2 = 1 physical run ran by batsmen.
      runsRan = Math.max(0, extraRuns - 1);
    } else if (input.extraType === 'NO_BALL') {
      runsRan = runsOffBat;
    } else if (input.extraType === 'BYE' || input.extraType === 'LEG_BYE') {
      runsRan = extraRuns;
    } else {
      runsRan = runsOffBat;
    }

    if (runsRan % 2 === 1) {
      // Swap strike on odd runs
      nextStrikerId = nonStrikerId;
      nextNonStrikerId = strikerId;
    }
  }

  // 7. Check Over Completion
  const overCompleted = isLegal && newLegalBalls % 6 === 0;

  // Update over summaries
  const overs = [...currentState.overs];
  const currentOverIndex = Math.floor((newLegalBalls - (isLegal && overCompleted ? 1 : 0)) / 6);
  let existingOverSummary = overs.find((o) => o.overNumber === currentOverIndex + 1);

  if (!existingOverSummary) {
    existingOverSummary = {
      overNumber: currentOverIndex + 1,
      bowlerId,
      bowlerName: bowler.name,
      deliveries: [deliveryRecord],
      runs: deliveryTotalRuns,
      wickets: isWicketDelivery ? 1 : 0,
      extras: extraRuns,
      isMaiden: false,
    };
    overs.push(existingOverSummary);
  } else {
    existingOverSummary.deliveries.push(deliveryRecord);
    existingOverSummary.runs += deliveryTotalRuns;
    existingOverSummary.wickets += isWicketDelivery ? 1 : 0;
    existingOverSummary.extras += extraRuns;
  }

  if (overCompleted) {
    // Check if maiden over: bowler conceded 0 runs charged to bowler in this over
    const overDeliveries = existingOverSummary.deliveries;
    let bowlerRunsInThisOver = 0;
    overDeliveries.forEach((d) => {
      let r = d.runsScored;
      if (d.extraType === 'WIDE' || d.extraType === 'NO_BALL') {
        r += d.extraRuns;
      }
      bowlerRunsInThisOver += r;
    });

    if (bowlerRunsInThisOver === 0) {
      existingOverSummary.isMaiden = true;
      bowler.maidens += 1;
      bowlerStats[bowlerId] = bowler;
    }

    // Standard cricket rule: Batsmen change ends at end of over!
    const tempEnd = nextStrikerId;
    nextStrikerId = nextNonStrikerId;
    nextNonStrikerId = tempEnd;
  }

  // 8. Check Innings Completion Conditions
  let inningsCompleted = false;
  let completionReason = '';

  const maxBalls = matchConfig.overs * 6;
  const maxWickets = matchConfig.playersPerTeam - 1; // e.g. 10 wickets in 11-player team

  if (currentState.target !== undefined && newTotalRuns >= currentState.target) {
    inningsCompleted = true;
    completionReason = 'Target reached';
  } else if (newWickets >= maxWickets) {
    inningsCompleted = true;
    completionReason = 'All out';
  } else if (newLegalBalls >= maxBalls) {
    inningsCompleted = true;
    completionReason = 'Overs completed';
  }

  const nextState: InningsState = {
    ...currentState,
    totalRuns: newTotalRuns,
    wickets: newWickets,
    legalBalls: newLegalBalls,
    currentStrikerId: nextStrikerId,
    currentNonStrikerId: nextNonStrikerId,
    currentBowlerId: overCompleted ? null : bowlerId,
    previousBowlerId: overCompleted ? bowlerId : currentState.previousBowlerId,
    batsmenStats,
    bowlerStats,
    deliveries,
    overs,
    fallOfWickets,
    partnerships,
    currentPartnership,
    extras,
    isCompleted: inningsCompleted,
    completionReason: inningsCompleted ? completionReason : undefined,
  };

  return {
    nextState,
    overCompleted,
    inningsCompleted,
  };
}

export function determineMatchResult(
  firstInnings: InningsState,
  secondInnings: InningsState,
  matchConfig: MatchConfig
): MatchResult {
  const target = (firstInnings.totalRuns || 0) + 1;
  const chasedRuns = secondInnings.totalRuns || 0;
  const chasingWickets = secondInnings.wickets || 0;
  const maxWickets = matchConfig.playersPerTeam - 1;

  if (chasedRuns >= target) {
    // Chasing team won
    const wicketsRemaining = Math.max(1, maxWickets - chasingWickets);
    return {
      winnerTeamId: secondInnings.battingTeamId,
      winnerTeamName: secondInnings.battingTeamName,
      marginText: `won by ${wicketsRemaining} wicket${wicketsRemaining > 1 ? 's' : ''}`,
      summary: `${secondInnings.battingTeamName} won by ${wicketsRemaining} wicket${wicketsRemaining > 1 ? 's' : ''}`,
      isTie: false,
    };
  }

  if (chasedRuns === target - 1) {
    // Tied!
    return {
      winnerTeamId: null,
      winnerTeamName: null,
      marginText: 'Match Tied',
      summary: 'Match Tied',
      isTie: true,
    };
  }

  // Defending team (1st batting team) won
  const runMargin = target - 1 - chasedRuns;
  return {
    winnerTeamId: firstInnings.battingTeamId,
    winnerTeamName: firstInnings.battingTeamName,
    marginText: `won by ${runMargin} run${runMargin > 1 ? 's' : ''}`,
    summary: `${firstInnings.battingTeamName} won by ${runMargin} run${runMargin > 1 ? 's' : ''}`,
    isTie: false,
  };
}

export function calculateManOfTheMatch(match: Match): {
  playerId: string;
  playerName: string;
  teamName: string;
  reason: string;
  confirmedByHost: boolean;
} {
  const allPlayers = [
    ...match.teams.teamA.players.map((p) => ({ ...p, teamName: match.teams.teamA.name, teamId: match.teams.teamA.id })),
    ...match.teams.teamB.players.map((p) => ({ ...p, teamName: match.teams.teamB.name, teamId: match.teams.teamB.id })),
  ];

  const scores: Record<
    string,
    {
      playerId: string;
      playerName: string;
      teamName: string;
      points: number;
      runs: number;
      balls: number;
      wickets: number;
      runsConceded: number;
      catches: number;
      runOuts: number;
      stumpings: number;
    }
  > = {};

  allPlayers.forEach((p) => {
    scores[p.id] = {
      playerId: p.id,
      playerName: p.name,
      teamName: p.teamName,
      points: 0,
      runs: 0,
      balls: 0,
      wickets: 0,
      runsConceded: 0,
      catches: 0,
      runOuts: 0,
      stumpings: 0,
    };
  });

  const allInnings = [...match.innings, ...(match.superOverInnings || [])].filter(Boolean) as InningsState[];

  allInnings.forEach((inn) => {
    // Batting contributions
    Object.values(inn.batsmenStats).forEach((b) => {
      if (scores[b.playerId]) {
        scores[b.playerId].runs += b.runs;
        scores[b.playerId].balls += b.balls;
        scores[b.playerId].points += b.runs;
        if (b.runs >= 100) scores[b.playerId].points += 35;
        else if (b.runs >= 50) scores[b.playerId].points += 20;
        if (b.balls >= 10 && b.strikeRate > 150) scores[b.playerId].points += 10;
      }
    });

    // Bowling contributions
    Object.values(inn.bowlerStats).forEach((bw) => {
      if (scores[bw.playerId]) {
        scores[bw.playerId].wickets += bw.wickets;
        scores[bw.playerId].runsConceded += bw.runsConceded;
        scores[bw.playerId].points += bw.wickets * 25;
        if (bw.wickets >= 3) scores[bw.playerId].points += 25;
        if (bw.legalBalls >= 12 && bw.economy <= 6.0) scores[bw.playerId].points += 15;
      }
    });

    // Fielding contributions
    inn.deliveries.forEach((del) => {
      if (del.wicket && del.wicket.fielderId && scores[del.wicket.fielderId]) {
        if (del.wicket.type === 'CAUGHT') {
          scores[del.wicket.fielderId].catches += 1;
          scores[del.wicket.fielderId].points += 10;
        } else if (del.wicket.type === 'RUN_OUT') {
          scores[del.wicket.fielderId].runOuts += 1;
          scores[del.wicket.fielderId].points += 12;
        } else if (del.wicket.type === 'STUMPED') {
          scores[del.wicket.fielderId].stumpings += 1;
          scores[del.wicket.fielderId].points += 15;
        }
      }
    });
  });

  // Match winner bonus (+15 pts)
  if (match.result && match.result.winnerTeamId) {
    allPlayers.forEach((p) => {
      if (p.teamId === match.result?.winnerTeamId && scores[p.id]) {
        scores[p.id].points += 15;
      }
    });
  }

  const sorted = Object.values(scores).sort((a, b) => b.points - a.points);
  const best = sorted[0] || {
    playerId: allPlayers[0]?.id || 'p1',
    playerName: allPlayers[0]?.name || 'Player',
    teamName: allPlayers[0]?.teamName || '',
    points: 0,
    runs: 0,
    balls: 0,
    wickets: 0,
    runsConceded: 0,
    catches: 0,
    runOuts: 0,
    stumpings: 0,
  };

  // Build human-readable explanation
  const reasons: string[] = [];
  if (best.runs > 0) reasons.push(`${best.runs} runs (${best.balls}b)`);
  if (best.wickets > 0) reasons.push(`${best.wickets} wkt${best.wickets > 1 ? 's' : ''}`);
  if (best.catches > 0) reasons.push(`${best.catches} catch${best.catches > 1 ? 'es' : ''}`);
  if (best.runOuts > 0) reasons.push(`${best.runOuts} run out`);
  if (best.stumpings > 0) reasons.push(`${best.stumpings} stumping`);

  const reasonText =
    reasons.length > 0 ? reasons.join(' + ') + ' - Match winning performance' : 'All-round match contribution';

  return {
    playerId: best.playerId,
    playerName: best.playerName,
    teamName: best.teamName,
    reason: reasonText,
    confirmedByHost: false,
  };
}
