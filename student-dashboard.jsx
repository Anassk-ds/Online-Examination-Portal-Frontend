import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from './useTheme.js';
import { getExams, getMyResults, getLeaderboard } from './apiClient.js';
import StudyNotes from './StudyNotes.jsx';
import {
  FiMenu, FiSun, FiMoon, FiLogOut, FiClock, FiFlag, FiEye, FiLock, FiChevronDown,
  FiCalendar, FiFileText, FiBarChart2, FiBookOpen, FiThumbsUp, FiCheckCircle, FiXCircle, FiUsers, FiAward, FiX
} from 'react-icons/fi';
import './studentDashboard.css';

const COLLEGE_NAME = 'Chalapathi Institute of Technology';

// take-exam.jsx sends people back here with these older tab names
const LEGACY_TABS = { Home: 'upcoming', Exams: 'upcoming', Results: 'my-tests', Notes: 'notes' };

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

const percentOf = (result) => {
  const outOf = result.totalMarks ?? result.totalQuestions;
  return outOf > 0 ? (result.score / outOf) * 100 : 0;
};

// Counts the questions the student actually answered (MCQ string or coding object).
const countAttempted = (answers = {}) =>
  Object.values(answers).filter((a) => (typeof a === 'object' && a !== null ? !!a.code?.trim() : !!a)).length;

const StudentDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState(LEGACY_TABS[location.state?.tab] || 'upcoming');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [leaderboard, setLeaderboard] = useState({ totalStudents: 0, rows: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(new Date());
  const [reportFor, setReportFor] = useState(null);

  const studentEmail = localStorage.getItem('userEmail') || '';

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [examList, myResults, board] = await Promise.all([getExams(), getMyResults(studentEmail), getLeaderboard()]);
        if (cancelled) return;
        setExams(examList);
        setResults(myResults);
        setLeaderboard(board);
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Could not reach the server.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [studentEmail]);

  const resultByExam = useMemo(() => new Map(results.map((r) => [r.examId, r])), [results]);

  // One row per exam, newest first, joined with this student's result (if any).
  const testRows = useMemo(() => {
    const rows = exams
      .map((exam) => {
        const result = resultByExam.get(exam._id);
        const ended = new Date(exam.endDate) < now;
        const status = result ? 'completed' : ended ? 'missed' : 'pending';
        return { key: exam._id, title: exam.title, status, result };
      });
    // keep results whose exam was deleted later, so they don't silently vanish
    const knownIds = new Set(exams.map((e) => e._id));
    results.filter((r) => !knownIds.has(r.examId)).forEach((r) =>
      rows.push({ key: r.id, title: r.examTitle || 'Exam Submission', status: 'completed', result: r })
    );
    return rows;
  }, [exams, results, resultByExam, now]);

  const upcomingExams = useMemo(
    () =>
      exams
        .filter((exam) => new Date(exam.endDate) >= now && !resultByExam.has(exam._id))
        .sort((a, b) => new Date(a.startDate) - new Date(b.startDate)),
    [exams, resultByExam, now]
  );

  const totalTests = exams.length;
  const completedCount = testRows.filter((r) => r.status === 'completed').length;
  const missedCount = testRows.filter((r) => r.status === 'missed').length;

  const myRank = leaderboard.rows.find((row) => row.email === studentEmail);

  const handleLogout = () => {
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  const navItems = [
    { key: 'upcoming', label: 'Upcoming Tests', icon: <FiCalendar /> },
    { key: 'my-tests', label: 'My Tests', icon: <FiFileText /> },
    { key: 'leaderboard', label: 'Leaderboard', icon: <FiBarChart2 /> },
    { key: 'notes', label: 'Study Notes', icon: <FiBookOpen /> }
  ];

  return (
    <div className="sd-shell page-fade-in">
      {/* ---------- top bar ---------- */}
      <header className="sd-topbar">
        <div className="sd-topbar-left">
          <button type="button" className="sd-icon-btn" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
            <FiMenu />
          </button>
          <span className="sd-brand"><span className="sd-brand-mark">E</span> Exam Portal</span>
        </div>

        <div className="sd-topbar-right">
          <button type="button" className="sd-icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'light' ? <FiMoon /> : <FiSun />}
          </button>
          <div className="sd-user">
            <button type="button" className="sd-user-btn" onClick={() => setMenuOpen(!menuOpen)}>
              <span>
                <strong>{studentEmail}</strong>
                <small>College assessed : {COLLEGE_NAME}</small>
              </span>
              <FiChevronDown />
            </button>
            {menuOpen && (
              <div className="sd-menu">
                <button type="button" onClick={handleLogout}><FiLogOut /> Log out</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="sd-body">
        {/* ---------- sidebar ---------- */}
        {sidebarOpen && (
          <nav className="sd-sidebar">
            <span className="sd-sidebar-label">ASSESSMENT</span>
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`sd-nav-item ${activeTab === item.key ? 'active' : ''}`}
                onClick={() => setActiveTab(item.key)}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* ---------- content ---------- */}
        <main className="sd-content">
          {loadError && <div className="alert-error">⚠️ {loadError} — check that your backend server is running.</div>}
          {loading && !loadError && <div className="sd-empty">Loading…</div>}

          {!loading && !loadError && activeTab === 'upcoming' && (
            <section className="sd-panel">
              <h2 className="sd-title">Upcoming Tests</h2>
              {upcomingExams.length === 0 ? (
                <div className="sd-empty">No upcoming assessments</div>
              ) : (
                <div className="sd-test-list">
                  {upcomingExams.map((exam) => {
                    const isOpen = new Date(exam.startDate) <= now;
                    return (
                      <div key={exam._id} className="sd-test-card">
                        <div>
                          <h4>{exam.title}</h4>
                          <div className="sd-test-meta">
                            <span><FiClock /> Starts: {new Date(exam.startDate).toLocaleString()}</span>
                            <span><FiFlag /> Ends: {new Date(exam.endDate).toLocaleString()}</span>
                            <span>⏱ {exam.durationMinutes} min</span>
                          </div>
                        </div>
                        <div className="sd-test-actions">
                          <button type="button" className="sd-btn-ghost" onClick={() => navigate(`/exams/${exam._id}`)}>
                            <FiEye /> View
                          </button>
                          {isOpen ? (
                            <button type="button" className="sd-btn-green" onClick={() => navigate(`/take-exam/${exam._id}`)}>
                              Start Exam
                            </button>
                          ) : (
                            <span className="sd-locked"><FiLock /> Locked</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {!loading && !loadError && activeTab === 'my-tests' && (
            <>
              <div className="sd-stats">
                <div className="sd-stat">
                  <div><span>Total Tests Attempted</span><strong>{completedCount}/{totalTests}</strong></div>
                  <i className="sd-stat-icon blue"><FiThumbsUp /></i>
                </div>
                <div className="sd-stat">
                  <div><span>Total Tests Completed</span><strong>{completedCount}/{totalTests}</strong></div>
                  <i className="sd-stat-icon green"><FiCheckCircle /></i>
                </div>
                <div className="sd-stat">
                  <div><span>Total Tests Missed</span><strong>{missedCount}/{totalTests}</strong></div>
                  <i className="sd-stat-icon red"><FiXCircle /></i>
                </div>
              </div>

              <section className="sd-panel">
                <h2 className="sd-title">My Tests</h2>
                {testRows.length === 0 ? (
                  <div className="sd-empty">No tests have been published yet.</div>
                ) : (
                  <div className="sd-table-scroll">
                    <table className="sd-table">
                      <thead>
                        <tr>
                          <th>Test Name</th><th>Status</th><th>Score</th><th>Percentage</th>
                          <th>Rank</th><th>Questions Attempted</th><th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {testRows.map((row) => {
                          const r = row.result;
                          return (
                            <tr key={row.key}>
                              <td className="sd-test-name">{row.title}</td>
                              <td><span className={`sd-pill ${row.status}`}>{row.status === 'pending' ? 'Pending' : row.status === 'missed' ? 'Missed' : 'Completed'}</span></td>
                              <td>{r ? `${r.score}/${r.totalMarks ?? r.totalQuestions}` : '—'}</td>
                              <td>{r ? `${percentOf(r).toFixed(2)}%` : '—'}</td>
                              <td>{r ? r.rank : '—'}</td>
                              <td>{r ? `${countAttempted(r.studentAnswers)}/${r.totalQuestions}` : '—'}</td>
                              <td>{r ? <button type="button" className="sd-btn-green sd-btn-small" onClick={() => setReportFor(r)}>View Report</button> : '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {!loading && !loadError && activeTab === 'leaderboard' && (
            <>
              <div className="sd-stats">
                <div className="sd-stat">
                  <div><span>Current Ranking</span><strong>{myRank ? `#${myRank.rank} of ${leaderboard.totalStudents}` : '—'}</strong></div>
                  <i className="sd-stat-icon green"><FiAward /></i>
                </div>
                <div className="sd-stat">
                  <div><span>Total Score</span><strong>{myRank ? myRank.totalScore : '—'}</strong></div>
                  <i className="sd-stat-icon blue"><FiBarChart2 /></i>
                </div>
                <div className="sd-stat">
                  <div><span>Average Score</span><strong>{myRank ? `${myRank.averagePercent}%` : '—'}</strong></div>
                  <i className="sd-stat-icon purple"><FiUsers /></i>
                </div>
              </div>

              <section className="sd-panel">
                <h2 className="sd-title">Leaderboard</h2>
                {leaderboard.rows.length === 0 ? (
                  <div className="sd-empty">No results yet — the leaderboard fills up once students submit exams.</div>
                ) : (
                  <div className="sd-table-scroll">
                    <table className="sd-table">
                      <thead>
                        <tr>
                          <th>Rank</th><th>Student Name</th><th>Email</th><th>Batch / Branch</th>
                          <th>Tests Completed</th><th>Total Score</th><th>Average Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.rows.map((row) => {
                          const isMe = row.email === studentEmail;
                          return (
                            <tr key={row.email} className={isMe ? 'sd-row-me' : ''}>
                              <td>{MEDALS[row.rank] || row.rank}</td>
                              <td className="sd-test-name">{row.name} {isMe && <span className="sd-you">You</span>}</td>
                              <td>{row.email}</td>
                              <td>{row.batchBranch || '—'}</td>
                              <td>{row.testsCompleted}</td>
                              <td>{row.totalScore}</td>
                              <td><strong>{row.averagePercent}%</strong></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'notes' && <StudyNotes studentEmail={studentEmail} />}
        </main>
      </div>

      {/* ---------- report modal ---------- */}
      {reportFor && (
        <div className="sd-modal-backdrop" onClick={() => setReportFor(null)}>
          <div className="sd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sd-modal-head">
              <div>
                <h3>{reportFor.examTitle || 'Exam Submission'}</h3>
                <small>
                  Submitted {new Date(reportFor.createdAt).toLocaleString()} · Score {reportFor.score}/{reportFor.totalMarks ?? reportFor.totalQuestions}
                  {' '}· Rank {reportFor.rank} of {reportFor.participants}
                </small>
              </div>
              <button type="button" className="sd-icon-btn" onClick={() => setReportFor(null)} aria-label="Close"><FiX /></button>
            </div>

            <div className="sd-modal-body">
              {Object.keys(reportFor.studentAnswers || {}).length === 0 && <p className="sd-empty">No answers were recorded.</p>}
              {Object.keys(reportFor.studentAnswers || {}).map((key) => {
                const ans = reportFor.studentAnswers[key];
                return (
                  <div key={key} className="sd-answer">
                    <strong>Question {parseInt(key, 10) + 1}: </strong>
                    {typeof ans === 'object' && ans !== null ? (
                      <div style={{ marginTop: '4px' }}>
                        <span className="dash-answer-lang-tag">{ans.lang?.toUpperCase()}</span>
                        {ans.totalCases !== undefined && (
                          <span className={`dash-testcase-summary ${ans.passedCount === ans.totalCases && ans.totalCases > 0 ? 'pass' : 'partial'}`}>
                            {ans.passedCount}/{ans.totalCases} test cases passed
                          </span>
                        )}
                        <pre className="dash-answer-code">{ans.code}</pre>
                      </div>
                    ) : (
                      <span>Selected: {ans}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
