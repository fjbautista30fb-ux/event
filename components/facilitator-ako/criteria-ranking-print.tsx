"use client";

import * as React from "react";

interface Participant {
  id: number;
  name: string;
  candidate_no: number;
  pageantCategory: {
    id: number;
    category: string;
  };
}

interface Criteria {
  id: number;
  citerion: string;
  points: number;
  rubric: {
    id: number;
    rubric: string;
  };
}

interface JudgeScore {
  id: number;
  score: number | null;
  judge_id: number;
  participant_id: number;
  criteria_id: number;
}

// Serialized format for scores
type SerializedScores = Array<{
  criteriaId: number;
  participantId: number;
  judgeId: number;
  score: JudgeScore;
}>;

interface CriteriaRankingPrintProps {
  criterion: Criteria;
  participants: Participant[];
  scoresData: SerializedScores;
  allJudges: Array<{ id: number; name: string }>;
}

export function CriteriaRankingPrint({
  criterion,
  participants,
  scoresData,
  allJudges,
}: CriteriaRankingPrintProps) {
  // Reconstruct scoresMap from serialized data for this criteria only
  const participantScoresMap = React.useMemo(() => {
    const map = new Map<number, Map<number, JudgeScore>>();

    scoresData
      .filter(({ criteriaId }) => criteriaId === criterion.id)
      .forEach(({ participantId, judgeId, score }) => {
        if (!map.has(participantId)) {
          map.set(participantId, new Map());
        }
        const judgeMap = map.get(participantId)!;
        judgeMap.set(judgeId, score);
      });

    return map;
  }, [scoresData, criterion.id]);

  // Calculate ranking for each participant
  const participantsWithRanking = React.useMemo(() => {
    return participants.map((participant) => {
      const judgeScoresMap =
        participantScoresMap.get(participant.id) || new Map();

      // Calculate average across all judges
      let totalScore = 0;
      const scores: Array<{
        judgeId: number;
        judgeName: string;
        score: number | null;
      }> = [];

      allJudges.forEach((judge) => {
        const score = judgeScoresMap.get(judge.id);
        const scoreValue = score?.score ?? null;
        scores.push({
          judgeId: judge.id,
          judgeName: judge.name,
          score: scoreValue,
        });
        if (scoreValue !== null && scoreValue !== undefined) {
          totalScore += scoreValue;
        }
      });

      const average = allJudges.length > 0 ? totalScore / allJudges.length : 0;

      return {
        participant,
        average,
        scores,
      };
    });
  }, [participants, participantScoresMap, allJudges]);

  // Sort by average descending
  const sortedRankings = React.useMemo(() => {
    return [...participantsWithRanking].sort((a, b) => b.average - a.average);
  }, [participantsWithRanking]);

  return (
    <div className="print-container-content">
      {/* Header */}
      <div className="text-center mb-6 print-avoid-break">
        <h1 className="text-2xl font-bold mb-2">CRITERIA RANKING</h1>
        <h2 className="text-xl font-semibold">{criterion.citerion}</h2>
        <p className="text-sm text-gray-600 mt-2">
          Max Points: {criterion.points} | Participants ranked by average score
          across all judges
        </p>
      </div>

      {/* Table */}
      <div className="mb-6">
        <table className="w-full border-collapse border border-gray-800 text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-800 px-2 py-2 text-left font-bold">
                Rank
              </th>
              <th className="border border-gray-800 px-2 py-2 text-left font-bold">
                Candidate #
              </th>
              {allJudges.map((judge) => (
                <th
                  key={judge.id}
                  className="border border-gray-800 px-2 py-2 text-center font-bold"
                >
                  {judge.name}
                </th>
              ))}
              <th className="border border-gray-800 px-2 py-2 text-center font-bold">
                Average
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRankings.map((ranking, index) => (
              <tr key={ranking.participant.id} className="print-avoid-break">
                <td className="border border-gray-800 px-2 py-2 text-center font-semibold">
                  {index + 1}
                </td>
                <td className="border border-gray-800 px-2 py-2 text-center">
                  {ranking.participant.candidate_no}
                </td>
                {ranking.scores.map((scoreData) => (
                  <td
                    key={scoreData.judgeId}
                    className="border border-gray-800 px-2 py-2 text-center"
                  >
                    {scoreData.score !== null && scoreData.score !== undefined
                      ? scoreData.score.toFixed(1)
                      : "-"}
                  </td>
                ))}
                <td className="border border-gray-800 px-2 py-2 text-center font-bold">
                  {ranking.average.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Signatures Section */}
      <div className="mt-8 print-avoid-break">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "2rem",
            marginTop: "3rem",
          }}
        >
          {allJudges.map((judge, index) => (
            <div key={judge.id} style={{ textAlign: "center" }}>
              <div
                style={{
                  borderTop: "2px solid #1f2937",
                  marginTop: "4rem",
                  paddingTop: "0.5rem",
                }}
              >
                <p
                  style={{ fontSize: "0.875rem", fontWeight: "600", margin: 0 }}
                >
                  {judge.name}
                </p>
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "#4b5563",
                    margin: "0.25rem 0 0 0",
                  }}
                >
                  Judge {index + 1}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center text-xs text-gray-600 print-avoid-break">
        <p>
          Generated on{" "}
          {new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}
