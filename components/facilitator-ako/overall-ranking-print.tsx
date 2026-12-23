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

interface OverallRankingPrintProps {
  categoryName: string;
  participants: Participant[];
  criteria: Criteria[];
  scoresData: SerializedScores;
  allJudges: Array<{ id: number; name: string }>;
}

export function OverallRankingPrint({
  categoryName,
  participants,
  criteria,
  scoresData,
  allJudges,
}: OverallRankingPrintProps) {
  // Reconstruct scoresMap from serialized data
  const scoresMap = React.useMemo(() => {
    const map = new Map<number, Map<number, Map<number, JudgeScore>>>();

    scoresData.forEach(({ criteriaId, participantId, judgeId, score }) => {
      if (!map.has(criteriaId)) {
        map.set(criteriaId, new Map());
      }
      const criteriaMap = map.get(criteriaId)!;

      if (!criteriaMap.has(participantId)) {
        criteriaMap.set(participantId, new Map());
      }
      const participantMap = criteriaMap.get(participantId)!;

      participantMap.set(judgeId, score);
    });

    return map;
  }, [scoresData]);

  // Calculate overall ranking for each participant
  const participantsWithRanking = React.useMemo(() => {
    return participants.map((participant) => {
      const criteriaAverages: Array<{
        criteriaId: number;
        criteriaName: string;
        average: number;
      }> = [];

      let totalSum = 0;

      criteria.forEach((criterion) => {
        const criteriaScoresMap = scoresMap.get(criterion.id) || new Map();
        const participantScoresMap =
          criteriaScoresMap.get(participant.id) || new Map();

        // Calculate average across all judges for this criteria
        let totalScore = 0;
        allJudges.forEach((judge) => {
          const score = participantScoresMap.get(judge.id);
          if (score && score.score !== null && score.score !== undefined) {
            totalScore += score.score;
          }
        });

        const average =
          allJudges.length > 0 ? totalScore / allJudges.length : 0;

        criteriaAverages.push({
          criteriaId: criterion.id,
          criteriaName: criterion.citerion,
          average,
        });

        totalSum += average;
      });

      return {
        participant,
        criteriaAverages,
        totalSum,
      };
    });
  }, [participants, criteria, scoresMap, allJudges]);

  // Sort by total sum descending
  const sortedRankings = React.useMemo(() => {
    return [...participantsWithRanking].sort((a, b) => b.totalSum - a.totalSum);
  }, [participantsWithRanking]);

  return (
    <div className="print-container-content">
      {/* Header */}
      <div className="text-center mb-6 print-avoid-break">
        <h1 className="text-2xl font-bold mb-2">OVERALL RANKING</h1>
        <h2 className="text-xl font-semibold">{categoryName}</h2>
        <p className="text-sm text-gray-600 mt-2">
          Total scores calculated by summing all criteria averages for each
          participant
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
              {criteria.map((criterion) => (
                <th
                  key={criterion.id}
                  className="border border-gray-800 px-2 py-2 text-center font-bold"
                >
                  <div className="flex flex-col">
                    <span className="text-xs">{criterion.citerion}</span>
                    <span className="text-xs font-normal">
                      (Max: {criterion.points})
                    </span>
                  </div>
                </th>
              ))}
              <th className="border border-gray-800 px-2 py-2 text-center font-bold">
                Total Sum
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
                {ranking.criteriaAverages.map((criteriaAvg) => (
                  <td
                    key={criteriaAvg.criteriaId}
                    className="border border-gray-800 px-2 py-2 text-center"
                  >
                    {criteriaAvg.average.toFixed(2)}
                  </td>
                ))}
                <td className="border border-gray-800 px-2 py-2 text-center font-bold">
                  {ranking.totalSum.toFixed(2)}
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
