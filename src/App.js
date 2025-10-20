import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Trophy, Target, Users, Settings, Play } from 'lucide-react';

const FantasyBasketballDashboard = () => {
  // Liga podatci – dohvat iz Python backend-a
  const [leagueTeams, setLeagueTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [teamsError, setTeamsError] = useState(null);


  const fetchLeagueTeams = async () => {
    try {
      setTeamsLoading(true);
      setTeamsError(null);
      const res = await fetch("http://127.0.0.1:8000/league-teams");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // Očekivani format iz backend-a: [{id, name, ...}] — frontend koristi samo id i name
      const mapped = (Array.isArray(data) ? data : []).map(t => ({ id: t.id, name: t.name, players: [] }));
      setLeagueTeams(mapped);
    } catch (e) {
      console.error("Neuspješan dohvat liga timova:", e);
      setTeamsError("Neuspješan dohvat liga timova. Pokušaj ponovno.");
      // Bez hardcodiranja: prikaži praznu listu i poruku o grešci
      setLeagueTeams([]);
    } finally {
      setTeamsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeagueTeams();
  }, []);

  const [selectedMyTeam, setSelectedMyTeam] = useState(null);
  const [selectedOpponent, setSelectedOpponent] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [statsData, setStatsData] = useState(null);
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analyzeError, setAnalyzeError] = useState(null);


  const fetchComparison = async (teamA, teamB) => {
    try {
      const response = await fetch("http://127.0.0.1:8000/compare-teams-by-team-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamAId: teamA.id,
          teamBId: teamB.id
        }),
      });
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Greška pri dohvaćanju podataka:", err);
      return null;
    }
  };


    const handleAnalyze = async () => {
        if (selectedMyTeam && selectedOpponent) {
            setAnalyzeError(null);
            setAnalyzeLoading(true);
            setStatsData(null);
            try {
                const data = await fetchComparison(selectedMyTeam, selectedOpponent);
                if (data) {
                    // Update selected teams with returned player data
                    const updatedMy = {
                        ...selectedMyTeam,
                        players: data.teamAPlayers || [],
                        roster: data.teamARoster || []
                    };
                    const updatedOpp = {
                        ...selectedOpponent,
                        players: data.teamBPlayers || [],
                        roster: data.teamBRoster || []
                    };

                    setSelectedMyTeam(updatedMy);
                    setSelectedOpponent(updatedOpp);

                    // Update league teams with roster data
                    setLeagueTeams(prev => prev.map(t =>
                        t.id === updatedMy.id ? updatedMy :
                            (t.id === updatedOpp.id ? updatedOpp : t)
                    ));

                    setStatsData({
                        myTeam: data.teamA,
                        opponent: data.teamB,
                    });
                    setShowAnalysis(true);
                }
            } catch (e) {
                setAnalyzeError("Neuspjela analiza. Provjeri backend servise i pokušaj ponovno.");
            } finally {
                setAnalyzeLoading(false);
            }
        }
    };

  const resetSelection = () => {
    setSelectedMyTeam(null);
    setSelectedOpponent(null);
    setShowAnalysis(false);
  };

  // Ako nisu odabrani timovi, prikaži team picker
  if (!showAnalysis) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-3">
                Odaberi 2 ekipe za usporedbu
              </h1>
              {teamsLoading && (
                <div className="mt-2 text-sm text-gray-600">Učitavanje timova...</div>
              )}
              {teamsError && (
                <div className="mt-3 inline-flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2">
                  <span>{teamsError}</span>
                  <button
                    onClick={fetchLeagueTeams}
                    className="ml-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-1 px-3 rounded"
                  >
                    Pokušaj ponovno
                  </button>
                </div>
              )}
            </div>

            {/* Team Selection */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Moj Tim */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-green-600 mb-4 text-center">
                  Ekipa A
                </h2>
                <div className="space-y-3">
                  {leagueTeams.map(team => (
                      <div
                          key={team.id}
                          onClick={() => setSelectedMyTeam(team)}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                              selectedMyTeam?.id === team.id
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-gray-200 hover:border-green-300'
                          }`}
                      >
                        <div className="font-semibold text-lg">{team.name}</div>
                      </div>
                  ))}
                </div>
              </div>

              {/* Protivnički Tim */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-red-600 mb-4 text-center">
                  Ekipa B
                </h2>
                <div className="space-y-3">
                  {leagueTeams
                      .filter(team => team.id !== selectedMyTeam?.id)
                      .map(team => (
                          <div
                              key={team.id}
                              onClick={() => setSelectedOpponent(team)}
                              className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                                  selectedOpponent?.id === team.id
                                      ? 'border-red-500 bg-red-50'
                                      : 'border-gray-200 hover:border-red-300'
                              }`}
                          >
                            <div className="font-semibold text-lg">{team.name}</div>
                          </div>
                      ))}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 text-center space-y-4">
              {selectedMyTeam && selectedOpponent && (
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h3 className="text-xl font-bold mb-4">Odabrani Matchup:</h3>
                    <div className="flex items-center justify-center gap-6 mb-6">
                      <div className="text-center">
                        <div className="text-lg font-semibold text-green-600">{selectedMyTeam.name}</div>
                      </div>
                      <div className="text-3xl">vs</div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-red-600">{selectedOpponent.name}</div>
                      </div>
                    </div>
                    <button
                        onClick={handleAnalyze}
                        disabled={!selectedMyTeam || !selectedOpponent || analyzeLoading}
                        className={`${(!selectedMyTeam || !selectedOpponent || analyzeLoading)
                          ? 'bg-gray-300 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold py-3 px-8 rounded-lg transition-colors duration-200 flex items-center gap-2 mx-auto`}
                    >
                      <Play className="w-5 h-5" />
                      {analyzeLoading ? 'Analiziram...' : 'Analiziraj Matchup'}
                    </button>
                  </div>
              )}

              {(!selectedMyTeam || !selectedOpponent) && (
                  <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                    <p className="text-yellow-800">
                      {!selectedMyTeam && !selectedOpponent
                          ? "Odaberi svoj tim i protivnika"
                          : !selectedMyTeam
                              ? "Odaberi svoj tim"
                              : "Odaberi protivnika"}
                    </p>
                  </div>
              )}
            </div>
          </div>
        </div>
    );
  }



  if (!statsData) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <p className="text-lg text-gray-700">Učitavanje podataka...</p>
        </div>
    );
  }

  // Postojeći kod za analizu...
  const getComparisonData = () => {
    const stats = Object.keys(statsData.myTeam);
    return stats.map(stat => {
      const myValue = statsData.myTeam[stat];
      const oppValue = statsData.opponent[stat];

      const isNegativeStat = stat === 'TO';
      const difference = isNegativeStat ? oppValue - myValue : myValue - oppValue;
      const percentageDiff = Math.abs(difference / oppValue * 100);

      let status = 'tie';
      let intensity = 'low';

      if (Math.abs(difference) > 0.01) {
        if (percentageDiff > 15) intensity = 'high';
        else if (percentageDiff > 7) intensity = 'medium';

        status = difference > 0 ? 'winning' : 'losing';
      }

      return {
        stat,
        myValue,
        oppValue,
        difference: difference,
        percentageDiff,
        status,
        intensity,
        displayStat: stat === 'FG%' || stat === 'FT%' ? (myValue * 100).toFixed(1) + '%' : myValue.toFixed(2)
      };
    });
  };

  const comparisonData = getComparisonData();

  const chartData = comparisonData.map(item => ({
    stat: item.stat,
    [selectedMyTeam.name]: item.stat.includes('%') ? item.myValue * 100 : item.myValue,
    [selectedOpponent.name]: item.stat.includes('%') ? item.oppValue * 100 : item.oppValue,
    difference: item.difference
  }));

  const getRadarData = () => {
    const maxValues = {
      '3PTM': 4, 'PTS': 30, 'REB': 12, 'AST': 10, 'ST': 2, 'BLK': 2, 'TO': 5, 'FG%': 0.6, 'FT%': 1
    };

    return comparisonData.map(item => ({
      stat: item.stat,
      [selectedMyTeam.name]: item.stat === 'TO' ?
          ((maxValues[item.stat] - item.myValue) / maxValues[item.stat]) * 100 :
          (item.myValue / maxValues[item.stat]) * 100,
      [selectedOpponent.name]: item.stat === 'TO' ?
          ((maxValues[item.stat] - item.oppValue) / maxValues[item.stat]) * 100 :
          (item.oppValue / maxValues[item.stat]) * 100
    }));
  };

  const radarData = getRadarData();

  const getStatusColor = (status, intensity) => {
    const colors = {
      winning: {
        low: 'bg-green-100 text-green-800 border-green-200',
        medium: 'bg-green-200 text-green-900 border-green-300',
        high: 'bg-green-300 text-green-900 border-green-400'
      },
      losing: {
        low: 'bg-red-100 text-red-800 border-red-200',
        medium: 'bg-red-200 text-red-900 border-red-300',
        high: 'bg-red-300 text-red-900 border-red-400'
      },
      tie: { low: 'bg-gray-100 text-gray-800 border-gray-200' }
    };
    return colors[status][intensity] || colors.tie.low;
  };

  const getStatusIcon = (status, intensity) => {
    if (status === 'winning') {
      return <TrendingUp className={`w-4 h-4 ${intensity === 'high' ? 'text-green-700' : 'text-green-600'}`} />;
    } else if (status === 'losing') {
      return <TrendingDown className={`w-4 h-4 ${intensity === 'high' ? 'text-red-700' : 'text-red-600'}`} />;
    }
    return <Minus className="w-4 h-4 text-gray-600" />;
  };

  const winCount = comparisonData.filter(item => item.status === 'winning').length;
  const loseCount = comparisonData.filter(item => item.status === 'losing').length;
  const tieCount = comparisonData.filter(item => item.status === 'tie').length;

  // Rosters display helpers
    const teamAHasRoster = Array.isArray(selectedMyTeam?.roster) && selectedMyTeam.roster.length > 0;
    const teamBHasRoster = Array.isArray(selectedOpponent?.roster) && selectedOpponent.roster.length > 0;


    const displayRosterA = selectedMyTeam?.roster || [];
    const displayRosterB = selectedOpponent?.roster || [];

  return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header s odabranim timovima */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-3">
              Fantasystična analiza
            </h1>
            <div className="flex items-center justify-center gap-4 mt-4">
            <span className="bg-green-100 text-green-800 px-4 py-2 rounded-lg font-semibold">
              {selectedMyTeam.name}
            </span>
              <span className="text-2xl">vs</span>
              <span className="bg-red-100 text-red-800 px-4 py-2 rounded-lg font-semibold">
              {selectedOpponent.name}
            </span>
            </div>
            <button
                onClick={resetSelection}
                className="mt-4 text-blue-600 hover:text-blue-800 underline"
            >
              Promijeni timove
            </button>
          </div>

          {/* Rezultat kartica */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <div className="flex items-center justify-center gap-8">
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">{winCount}</div>
                <div className="text-sm text-gray-600 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  {selectedMyTeam.name} pobjeđuje
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600">{loseCount}</div>
                <div className="text-sm text-gray-600 flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  {selectedOpponent.name} pobjeđuje
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-600">{tieCount}</div>
                <div className="text-sm text-gray-600 flex items-center gap-1">
                  <Minus className="w-4 h-4" />
                  Izjednačeno
                </div>
              </div>
            </div>
          </div>

          {/* Statistike grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {comparisonData.map((item) => (
                <div
                    key={item.stat}
                    className={`rounded-lg border-2 p-4 transition-all duration-200 hover:shadow-md ${getStatusColor(item.status, item.intensity)}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-lg">{item.stat}</h3>
                    {getStatusIcon(item.status, item.intensity)}
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{selectedMyTeam.name}:</span>
                      <span className="font-bold text-lg">{item.displayStat}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{selectedOpponent.name}:</span>
                      <span className="font-bold text-lg">
                    {item.stat.includes('%') ? (item.oppValue * 100).toFixed(1) + '%' : item.oppValue.toFixed(2)}
                  </span>
                    </div>

                    {item.status !== 'tie' && (
                        <div className="pt-2 border-t border-current border-opacity-20">
                          <div className="text-xs font-medium">
                            {item.status === 'winning' ? '+' : ''}{item.difference.toFixed(2)}
                            <span className="ml-1">({item.percentageDiff.toFixed(1)}%)</span>
                          </div>
                        </div>
                    )}
                  </div>
                </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* Bar Chart */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Users className="text-blue-500" />
                Usporedba statistika
              </h2>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="stat" />
                  <YAxis />
                  <Tooltip
                      formatter={(value, name) => [
                        typeof value === 'number' ? value.toFixed(2) : value,
                        name
                      ]}
                  />
                  <Legend />
                  <Bar dataKey={selectedMyTeam.name} fill="#3B82F6" />
                  <Bar dataKey={selectedOpponent.name} fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Radar Chart */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Radar usporedba</h2>
              <ResponsiveContainer width="100%" height={400}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="stat" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} />
                  <Radar
                      name={selectedMyTeam.name}
                      dataKey={selectedMyTeam.name}
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.3}
                      strokeWidth={2}
                  />
                  <Radar
                      name={selectedOpponent.name}
                      dataKey={selectedOpponent.name}
                      stroke="#EF4444"
                      fill="#EF4444"
                      fillOpacity={0.3}
                      strokeWidth={2}
                  />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

            {/* Rosteri timova */}
            <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Rosteri timova</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="text-lg font-semibold text-green-700 mb-3">{selectedMyTeam.name}</h3>
                        {!teamAHasRoster && (
                            <p className="text-xs text-gray-500 mb-2">Prikazani su izmišljeni podaci (mock) dok ne dobijemo stvarni roster.</p>
                        )}
                        <ul className="space-y-2">
                            {displayRosterA.map(p => (
                                <li key={`A-${p.id}-${p.name}`} className="flex items-center justify-between px-3 py-2 bg-green-50 border border-green-100 rounded">
                                    <span className="font-medium">{p.name} (#{p.number})</span>
                                    <span className="text-xs text-green-700">{p.position} - {p.team}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-red-700 mb-3">{selectedOpponent.name}</h3>
                        {!teamBHasRoster && (
                            <p className="text-xs text-gray-500 mb-2">Prikazani su izmišljeni podaci (mock) dok ne dobijemo stvarni roster.</p>
                        )}
                        <ul className="space-y-2">
                            {displayRosterB.map(p => (
                                <li key={`B-${p.id}-${p.name}`} className="flex items-center justify-between px-3 py-2 bg-red-50 border border-red-100 rounded">
                                    <span className="font-medium">{p.name} (#{p.number})</span>
                                    <span className="text-xs text-red-700">{p.position} - {p.team}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

          {/* Footer info */}
          <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Legenda intenziteta:</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-green-100 border-2 border-green-200 rounded"></div>
                <span className="text-sm">Mala prednost (do 7%)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-green-200 border-2 border-green-300 rounded"></div>
                <span className="text-sm">Srednja prednost (7-15%)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-green-300 border-2 border-green-400 rounded"></div>
                <span className="text-sm">Velika prednost (15%+)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
};

export default FantasyBasketballDashboard;