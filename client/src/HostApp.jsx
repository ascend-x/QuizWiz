import React, { useEffect, useState } from 'react';
import { useSocket } from './context/SocketContext';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import canvasConfetti from 'canvas-confetti';

export default function HostApp() {
    const socket = useSocket();
    const [gameState, setGameState] = useState('AUTH');
    const [pin, setPin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [players, setPlayers] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [answerStats, setAnswerStats] = useState(null);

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
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="glass p-10 rounded-3xl w-full max-w-sm flex flex-col gap-6 shadow-xl">
                    <h1 className="text-4xl font-black text-center text-slate-700 tracking-wide">HOST LOGIN</h1>
                    <p className="opacity-60 text-center text-sm font-medium text-slate-600">Enter Admin PIN</p>

                    <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full p-4 rounded-xl bg-white/50 border-2 border-white text-center text-2xl font-bold tracking-widest text-slate-800 focus:outline-none focus:border-pastel-4 transition-colors placeholder-slate-400"
                        placeholder="PIN"
                        maxLength={4}
                    />

                    {error && <p className="text-red-500 font-bold text-center text-sm">{error}</p>}

                    <button
                        onClick={attemptLogin}
                        className="w-full py-4 rounded-xl font-bold text-lg bg-slate-800 text-white hover:bg-slate-900 shadow-lg transition-transform active:scale-95"
                    >
                        START SESSION
                    </button>
                </div>
            </div>
        );
    }

    if (gameState === 'INIT') return <div className="text-white text-3xl font-black center-screen animate-bounce drop-shadow-md">CONNECTING...</div>;

    return (
        <div className="min-h-screen text-slate-800 font-sans overflow-hidden">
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
                <div className="glass px-10 py-8 rounded-3xl flex flex-col items-start gap-1 shadow-sm">
                    <span className="text-sm font-bold tracking-widest uppercase opacity-50 text-slate-600">Join at quizwiz.local</span>
                    <div className="flex items-baseline gap-4">
                        <span className="text-2xl font-bold opacity-80 text-slate-700">PIN:</span>
                        <span className="text-8xl font-black text-slate-800">{pin}</span>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-3xl shadow-xl transform rotate-2">
                    <QRCodeSVG value={joinUrl} size={160} />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto z-10 scrollbar-hide px-4">
                <div className="flex flex-wrap gap-4 justify-center mt-10 content-start">
                    <AnimatePresence>
                        {players.map((p, i) => (
                            <motion.div
                                key={p.id}
                                initial={{ scale: 0, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }}
                                transition={{ type: "spring", delay: i * 0.05 }}
                                className="bg-white/80 px-6 py-3 rounded-full flex items-center gap-3 hover:bg-white transition-colors shadow-sm border-2 border-white"
                            >
                                <span className="text-3xl">{p.avatar}</span>
                                <span className="text-2xl font-bold tracking-wide text-slate-700">{p.nickname}</span>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {players.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
                        <p className="text-3xl font-bold tracking-widest animate-pulse text-white">WAITING FOR PLAYERS...</p>
                    </div>
                )}
            </div>

            <div className="flex justify-between items-center mt-8 px-8 z-10">
                <div className="glass px-8 py-4 rounded-full shadow-sm bg-white/40">
                    <span className="font-black text-3xl text-slate-800">{players.length}</span>
                    <span className="opacity-60 font-bold ml-3 text-xl">READY</span>
                </div>

                <button
                    onClick={onStart} disabled={players.length === 0}
                    className="bg-slate-800 text-white text-3xl font-black px-16 py-6 rounded-full hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50 disabled:transform-none"
                >
                    START GAME
                </button>
            </div>
        </motion.div>
    );
}

function QuestionView({ data, onEnd }) {
    const [timeLeft, setTimeLeft] = useState(data.time);
    const totalTime = data.time;

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(timer);
                    onEnd();
                    return 0;
                }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
            className="flex flex-col h-screen p-6"
        >
            {/* Timer Bar */}
            <div className="w-full h-4 bg-white/30 rounded-full mb-8 overflow-hidden backdrop-blur-sm border border-white/40">
                <motion.div
                    className="h-full bg-slate-800 shadow-sm"
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: totalTime, ease: "linear" }}
                />
            </div>

            <div className="flex-none h-[30vh] flex items-center justify-center p-8 text-center relative mb-6">
                <div className="glass absolute inset-0 rounded-3xl -z-10 shadow-sm" />
                <h1 className="text-5xl md:text-7xl font-black leading-tight max-w-6xl text-slate-800">
                    {data.question}
                </h1>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-6">
                {data.options.map((opt, idx) => {
                    const colors = ['bg-pastel-1', 'bg-pastel-2', 'bg-pastel-3', 'bg-pastel-4'];
                    const shapes = ['▲', '◆', '●', '■'];

                    return (
                        <div key={idx} className={`${colors[idx]} rounded-2xl flex items-center justify-between p-8 relative overflow-hidden group shadow-md border-4 border-white transform hover:-translate-y-1 transition-transform`}>
                            <span className="text-8xl font-black text-black/5 absolute -right-6 -bottom-6 group-hover:scale-110 transition-transform">{shapes[idx]}</span>
                            <div className="flex items-center gap-6 z-10 w-full">
                                <span className="text-4xl opacity-50 font-mono text-slate-800">{shapes[idx]}</span>
                                <span className="text-3xl md:text-5xl font-bold text-slate-800 leading-tight break-words" style={{ overflowWrap: 'anywhere' }}>{opt}</span>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="h-16 flex justify-between items-center px-4 mt-4">
                <div className="font-mono text-xl opacity-70 font-bold bg-white/50 px-4 py-1 rounded-full text-slate-600">Q{data.index + 1} / {data.total}</div>
                <button onClick={onEnd} className="text-slate-500 text-sm font-bold hover:text-slate-800 uppercase tracking-widest border-2 border-slate-300 px-6 py-2 rounded-full hover:bg-white/40 transition-colors">Skip Timer</button>
            </div>
        </motion.div>
    );
}

function RevealView({ stats, onValues }) {
    const maxVal = Math.max(...stats.counts, 1);

    // Pastel Bars
    const bars = ['bg-pastel-1', 'bg-pastel-2', 'bg-pastel-3', 'bg-pastel-4'];

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col h-screen p-8 items-center justify-center relative overflow-hidden"
        >
            <h1 className="text-6xl font-black text-slate-800 mb-16 tracking-tight z-10">VOTES</h1>

            <div className="flex items-end justify-center w-full max-w-5xl h-96 gap-12 mb-16 z-10 bg-white/40 p-12 rounded-3xl backdrop-blur-md shadow-sm border-2 border-white">
                {stats.counts.map((count, idx) => {
                    const heightPercentage = Math.max((count / maxVal) * 100, 5); // Min height
                    const isCorrect = idx === stats.correctIndex;

                    return (
                        <div key={idx} className="flex flex-col items-center flex-1 h-full justify-end group">
                            <div className="mb-4 text-5xl font-black text-slate-700">{count}</div>
                            <motion.div
                                initial={{ height: 0 }} animate={{ height: `${heightPercentage}%` }}
                                transition={{ type: "spring", bounce: 0.2 }}
                                className={`w-full ${bars[idx]} rounded-t-2xl relative min-h-[20px] shadow-sm border-x-2 border-t-2 border-white ${isCorrect ? 'ring-4 ring-slate-800 ring-offset-4 ring-offset-white' : 'opacity-80 grayscale-[30%]'}`}
                            >
                                {isCorrect && (
                                    <div className="absolute -top-24 left-0 right-0 flex justify-center animate-bounce">
                                        <span className="text-7xl filter drop-shadow-sm">✅</span>
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    )
                })}
            </div>

            <button onClick={onValues} className="bg-slate-800 text-white px-16 py-6 rounded-full text-3xl font-black hover:scale-105 transition-all z-10 shadow-xl">
                SHOW LEADERBOARD
            </button>
        </motion.div>
    )
}

function LeaderboardView({ data, onNext, isFinal }) {
    useEffect(() => {
        if (isFinal) {
            const end = Date.now() + 5000;
            const colors = ['#B5C7EB', '#9EF0FF', '#A4A5F5', '#8E70CF']; // Pastel Confetti
            (function frame() {
                canvasConfetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors });
                canvasConfetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors });
                if (Date.now() < end) requestAnimationFrame(frame);
            }());
        }
    }, [isFinal]);

    const top3 = data.slice(0, 3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col h-screen items-center justify-center p-8"
        >
            <h1 className="text-8xl font-black mb-12 tracking-tighter text-slate-800 text-center leading-tight drop-shadow-sm">
                {isFinal ? "GAME OVER" : "TOP PLAYERS"}
            </h1>

            <div className="flex items-end justify-center gap-6 mb-16 h-[550px] w-full max-w-6xl px-4">
                {podiumOrder.map((p, i) => {
                    const rank = p === top3[0] ? 1 : p === top3[1] ? 2 : 3;
                    const height = rank === 1 ? 'h-96' : rank === 2 ? 'h-72' : 'h-48';
                    const barColor = rank === 1
                        ? 'bg-pastel-2'
                        : rank === 2
                            ? 'bg-pastel-1'
                            : 'bg-pastel-3';

                    return (
                        <motion.div
                            key={p.id}
                            initial={{ y: 500, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ type: "spring", delay: i * 0.2, bounce: 0.4 }}
                            className={`flex flex-col items-center justify-end w-1/3 max-w-[280px]`}
                        >
                            <div className="flex flex-col items-center mb-6 relative z-10 bg-white/40 p-4 rounded-2xl backdrop-blur-sm border border-white">
                                <span className="text-8xl mb-2 filter drop-shadow-sm">{p.avatar}</span>
                                <span className="text-3xl font-black text-slate-800 truncate w-full block text-center max-w-[250px]">{p.nickname}</span>
                                <span className="text-2xl font-mono text-slate-600 font-bold mt-1">{p.score} pts</span>
                            </div>

                            <div className={`w-full ${height} ${barColor} rounded-t-3xl flex items-start justify-center pt-6 relative border-4 border-white shadow-lg`}>
                                <span className="text-8xl font-black text-white/40 mix-blend-overlay">{rank}</span>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {!isFinal && (
                <button onClick={onNext} className="mt-4 bg-slate-800 text-white text-3xl font-black px-20 py-6 rounded-full shadow-2xl hover:scale-105 transition-transform">
                    NEXT QUESTION
                </button>
            )}
        </motion.div>
    );
}
