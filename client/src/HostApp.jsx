import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from './context/SocketContext';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import canvasConfetti from 'canvas-confetti';

export default function HostApp() {
    const socket = useSocket();
    const [gameState, setGameState] = useState('AUTH'); // AUTH, INIT, LOBBY, QUESTION, REVEAL, LEADERBOARD, FINISHED
    const [pin, setPin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [players, setPlayers] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [answerStats, setAnswerStats] = useState(null); // { counts: [], correctIndex: 0 }

    // Persistence
    useEffect(() => {
        if (!socket) return;

        const savedPin = localStorage.getItem('quiz_pin');
        const savedSecret = localStorage.getItem('quiz_secret');

        if (savedPin && savedSecret) {
            socket.emit('host:reconnect', { pin: savedPin, secret: savedSecret });
            setGameState('INIT');
        }

        socket.on('game:created', ({ pin, secret }) => {
            setPin(pin);
            localStorage.setItem('quiz_pin', pin);
            localStorage.setItem('quiz_secret', secret);
            setGameState('LOBBY');
        });

        socket.on('game:reconnected', ({ game }) => {
            setPin(game.pin);
            setPlayers(game.players);
            setGameState(game.status);
            if (game.currentQuestion) setCurrentQuestion(game.currentQuestion);
        });

        socket.on('error', (err) => {
            if (err.message === "Could not reconnect") {
                localStorage.removeItem('quiz_pin');
                localStorage.removeItem('quiz_secret');
                setGameState('AUTH');
                setError("Session expired OR Invalid Token.");
            } else if (err.message === "Invalid Admin Password") {
                setError("Invalid Password. Check server terminal.");
                setGameState('AUTH');
            }
        });

        socket.on('room:update', ({ players }) => {
            setPlayers(players);
        });

        socket.on('game:started', () => {
            setGameState('QUESTION');
        });

        socket.on('question:new', (q) => {
            setGameState('QUESTION');
            setCurrentQuestion(q);
        });

        socket.on('game:reveal', ({ answerCounts, correctIndex }) => {
            setAnswerStats({ counts: answerCounts, correctIndex });
            setGameState('REVEAL');
        });

        socket.on('game:leaderboard', (data) => {
            setLeaderboard(data);
            setGameState('LEADERBOARD');
        });

        socket.on('game:finished', (data) => {
            setLeaderboard(data);
            setGameState('FINISHED');
        });

        return () => socket.off();
    }, [socket]);

    const attemptLogin = () => {
        socket.emit('host:createGame', password);
    };

    const startGame = () => {
        socket.emit('game:start');
    };

    const endQuestion = () => {
        socket.emit('host:endQuestion');
    };

    const showLeaderboard = () => {
        socket.emit('host:showLeaderboard');
    };

    const nextQuestion = () => {
        socket.emit('host:nextQuestion');
    };

    if (gameState === 'AUTH') {
        return (
            <div className="min-h-screen bg-quiz-bg text-white font-sans flex items-center justify-center p-4">
                <div className="bg-white/10 p-8 rounded-2xl backdrop-blur-md w-full max-w-sm">
                    <h1 className="text-3xl font-black mb-6 text-center">Host Login</h1>
                    <p className="mb-4 opacity-80 text-center">Enter the password shown in the server terminal.</p>
                    <input
                        type="password"
                        placeholder="Admin Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full p-4 rounded-xl text-black font-bold text-center text-xl mb-4"
                    />
                    {error && <p className="text-red-400 font-bold mb-4 text-center">{error}</p>}
                    <button
                        onClick={attemptLogin}
                        className="bg-white text-quiz-bg w-full p-4 rounded-xl font-bold text-xl shadow-lg hover:scale-105 transition-transform"
                    >
                        Create Session
                    </button>
                </div>
            </div>
        );
    }

    if (gameState === 'INIT') return <div className="text-white text-2xl center-screen">Connecting...</div>;

    return (
        <div className="min-h-screen bg-quiz-bg text-white font-sans overflow-hidden">
            <AnimatePresence mode="wait">
                {gameState === 'LOBBY' && (
                    <LobbyView key="lobby" pin={pin} players={players} onStart={startGame} />
                )}
                {gameState === 'QUESTION' && currentQuestion && (
                    <QuestionView key={currentQuestion.index} data={currentQuestion} onEnd={endQuestion} />
                )}
                {gameState === 'REVEAL' && answerStats && (
                    <RevealView key="reveal" stats={answerStats} onValues={() => showLeaderboard()} />
                )}
                {gameState === 'LEADERBOARD' && (
                    <LeaderboardView key="leaderboard" data={leaderboard} onNext={nextQuestion} />
                )}
                {gameState === 'FINISHED' && (
                    <LeaderboardView key="finished" data={leaderboard} isFinal={true} />
                )}
            </AnimatePresence>
        </div>
    );
}

// Components

function LobbyView({ pin, players, onStart }) {
    const joinUrl = `${window.location.protocol}//${window.location.hostname}:3000`;

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col h-screen p-8 relative"
        >
            <div className="flex justify-between items-start mb-8 z-10">
                <div className="bg-white/10 p-6 rounded-xl backdrop-blur-sm border border-white/20 shadow-xl">
                    <p className="text-xl opacity-80 font-bold mb-2">Join at <span className="text-yellow-400">quizwiz.local</span> with PIN:</p>
                    <p className="text-8xl font-black tracking-widest text-white drop-shadow-lg">{pin}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-2xl transform rotate-2">
                    <QRCodeSVG value={joinUrl} size={150} />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto z-10">
                <div className="flex flex-wrap gap-6 justify-center mt-10">
                    <AnimatePresence>
                        {players.map((p) => (
                            <motion.div
                                key={p.id}
                                initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 10 }}
                                className="bg-white text-quiz-bg px-6 py-3 rounded-full text-2xl font-bold shadow-lg flex items-center gap-3 hover:scale-110 transition-transform"
                            >
                                <span className="text-3xl">{p.avatar}</span>
                                {p.nickname}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>

            <div className="flex justify-between items-center mt-8 px-12 z-10">
                <p className="text-3xl font-bold drop-shadow-md">{players.length} Players</p>
                <button
                    onClick={onStart} disabled={players.length === 0}
                    className="bg-white text-quiz-bg text-3xl font-black px-16 py-6 rounded-full hover:scale-105 active:scale-95 transition-all shadow-[0_10px_0_rgb(0,0,0,0.2)]"
                >
                    START GAME
                </button>
            </div>
        </motion.div>
    );
}

function QuestionView({ data, onEnd }) {
    const [timeLeft, setTimeLeft] = useState(data.time);

    // Timer bug fix: key was moved to parent, ensuring this component unmounts/remounts
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(timer);
                    onEnd(); // Auto-trigger reveal
                    return 0;
                }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []); // Run once on mount

    const colors = ['bg-quiz-red', 'bg-quiz-blue', 'bg-quiz-yellow', 'bg-quiz-green'];
    const shapes = ['▲', '◆', '●', '■'];

    return (
        <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            className="flex flex-col h-screen"
        >
            <div className="h-[40vh] bg-white text-quiz-bg flex items-center justify-center p-12 text-center shadow-md z-10 relative">
                <h1 className="text-5xl md:text-7xl font-black leading-tight">{data.question}</h1>
                <div className="absolute -bottom-10 bg-purple-600 w-24 h-24 rounded-full flex items-center justify-center border-8 border-white shadow-lg">
                    <span className="text-4xl font-bold text-white">{timeLeft}</span>
                </div>
            </div>

            <div className="flex-1 p-6 grid grid-cols-2 gap-6 mt-8">
                {data.options.map((opt, idx) => (
                    <div key={idx} className={`${colors[idx]} rounded-2xl flex items-center justify-between p-10 shadow-xl relative overflow-hidden`}>
                        <span className="text-6xl font-black text-black/20 absolute left-6">{shapes[idx]}</span>
                        <span className="text-3xl md:text-5xl font-bold text-white z-10 drop-shadow-md">{opt}</span>
                    </div>
                ))}
            </div>
            <div className="h-12 flex justify-end px-8">
                <button onClick={onEnd} className="text-white/50 text-xl font-bold hover:text-white">End Question Early</button>
            </div>
        </motion.div>
    );
}

function RevealView({ stats, onValues }) {
    const colors = ['bg-quiz-red', 'bg-quiz-blue', 'bg-quiz-yellow', 'bg-quiz-green'];
    const shapes = ['▲', '◆', '●', '■'];
    const maxVal = Math.max(...stats.counts, 1); // Avoid div by zero

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col h-screen p-8 bg-quiz-bg items-center justify-center"
        >
            <h1 className="text-5xl font-black text-white mb-12">Answer Distribution</h1>

            <div className="flex items-end justify-center w-full max-w-4xl h-96 gap-8 mb-12">
                {stats.counts.map((count, idx) => {
                    const heightPercentage = (count / maxVal) * 100;
                    const isCorrect = idx === stats.correctIndex;

                    return (
                        <div key={idx} className="flex flex-col items-center flex-1 h-full justify-end">
                            <div className="mb-4 text-3xl font-bold text-white">{count}</div>
                            <motion.div
                                initial={{ height: 0 }} animate={{ height: `${heightPercentage}%` }}
                                className={`w-full ${colors[idx]} rounded-t-xl relative ${isCorrect ? 'ring-8 ring-white' : 'opacity-60'}`}
                            >
                                {isCorrect && (
                                    <div className="absolute -top-16 left-0 right-0 flex justify-center">
                                        <span className="text-5xl">✅</span>
                                    </div>
                                )}
                            </motion.div>
                            <div className="mt-4 text-4xl text-white/50">{shapes[idx]}</div>
                        </div>
                    )
                })}
            </div>

            <button onClick={onValues} className="bg-white text-quiz-bg text-3xl font-black px-12 py-4 rounded-full shadow-lg hover:scale-105 transition-transform">
                Show Leaderboard
            </button>
        </motion.div>
    )
}

function LeaderboardView({ data, onNext, isFinal }) {
    useEffect(() => {
        if (isFinal) {
            canvasConfetti({ particleCount: 200, spread: 100, origin: { y: 0.6 } });
        }
    }, [isFinal]);

    const top3 = data.slice(0, 3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col h-screen items-center justify-center p-8 bg-gradient-to-b from-quiz-bg to-purple-900"
        >
            <h1 className="text-6xl font-black mb-4 tracking-wider drop-shadow-lg text-white">
                {isFinal ? "🏆 PODIUM 🏆" : "LEADERBOARD"}
            </h1>

            <div className="flex items-end justify-center gap-4 mb-12 h-[500px] w-full max-w-4xl px-4">
                {podiumOrder.map((p, i) => {
                    const rank = p === top3[0] ? 1 : p === top3[1] ? 2 : 3;
                    const height = rank === 1 ? 'h-80' : rank === 2 ? 'h-60' : 'h-40';
                    const color = rank === 1 ? 'bg-yellow-400' : rank === 2 ? 'bg-slate-300' : 'bg-orange-500';

                    return (
                        <motion.div
                            key={p.id}
                            initial={{ y: 500, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ type: "spring", delay: i * 0.2, bounce: 0.4 }}
                            className={`flex flex-col items-center justify-end w-1/3 max-w-[200px]`}
                        >
                            <div className="flex flex-col items-center mb-4">
                                <span className="text-6xl mb-2 filter drop-shadow-lg">{p.avatar}</span>
                                <span className="text-2xl font-bold text-center text-white drop-shadow-md truncate w-full">{p.nickname}</span>
                                <span className="text-xl font-mono text-white/80">{p.score}</span>
                            </div>
                            <div className={`w-full ${height} ${color} rounded-t-lg shadow-2xl flex items-start justify-center pt-4 relative`}>
                                <span className="text-5xl font-black text-black/20">{rank}</span>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {!isFinal && (
                <button onClick={onNext} className="mt-8 bg-white text-quiz-bg text-2xl font-black px-12 py-4 rounded-full shadow-lg hover:scale-105 transition-transform">
                    Next Question
                </button>
            )}
        </motion.div>
    );
}
