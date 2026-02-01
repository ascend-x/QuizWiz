import React, { useState, useEffect } from 'react';
import { useSocket } from './context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const AVATARS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐙', '🦄'];

export default function PlayerApp() {
    const socket = useSocket();
    const [view, setView] = useState('JOIN');
    const [nickname, setNickname] = useState('');
    const [avatar, setAvatar] = useState('🐶');
    const [pin, setPin] = useState('');
    const [score, setScore] = useState(0);
    const [feedback, setFeedback] = useState(null);
    const [msg, setMsg] = useState('');

    useEffect(() => {
        if (!socket) return;

        socket.on('player:joined', ({ nickname, avatar }) => {
            setNickname(nickname);
            setAvatar(avatar);
            setView('WAITING');
        });

        socket.on('error', ({ message }) => {
            alert(message);
        });

        socket.on('game:started', () => {
            setFeedback(null);
            setView('GAMEPAD');
        });

        socket.on('question:start', () => {
            setFeedback(null);
            setView('GAMEPAD');
        });

        socket.on('player:answerResult', (result) => {
            setFeedback(result);
            if (result.correct) setScore(s => s + result.points);
            setView('RESULT');
        });

        socket.on('game:finished', () => {
            setMsg("Game Over! Eyes on the Host.");
            setView('WAITING');
        });

        return () => socket.off();
    }, [socket]);

    const joinGame = () => {
        if (!nickname || !pin) return;
        socket.emit('player:joinGame', { pin, nickname, avatar });
    };

    const submitAnswer = (idx) => {
        socket.emit('player:answer', { answerIndex: idx });
        setView('WAITING');
        setMsg("Submitted...");
    };

    return (
        <div className="min-h-screen text-slate-800 font-sans overflow-hidden">
            <AnimatePresence mode="wait">
                {view === 'JOIN' && (
                    <JoinView
                        key="join" pin={pin} setPin={setPin}
                        name={nickname} setName={setNickname}
                        avatar={avatar} setAvatar={setAvatar}
                        onJoin={joinGame}
                    />
                )}
                {view === 'WAITING' && (
                    <WaitingView key="waiting" msg={msg} nickname={nickname} avatar={avatar} score={score} />
                )}
                {view === 'GAMEPAD' && (
                    <GamepadView key="gamepad" onSubmit={submitAnswer} />
                )}
                {view === 'RESULT' && feedback && (
                    <ResultView key="result" correct={feedback.correct} points={feedback.points} score={score} />
                )}
            </AnimatePresence>
        </div>
    );
}

function JoinView({ pin, setPin, name, setName, avatar, setAvatar, onJoin }) {
    const [showAvatars, setShowAvatars] = useState(false);

    return (
        <motion.div
            initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -50, opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen p-6 gap-6"
        >
            <h1 className="text-6xl font-black mb-4 text-center text-slate-800 tracking-wider italic">QuizWiz</h1>

            <div className="glass p-8 rounded-3xl w-full max-w-sm flex flex-col gap-5 shadow-xl bg-white/40">
                <div>
                    <label className="text-xs uppercase font-bold tracking-wider opacity-60 ml-2 text-slate-700">Game PIN</label>
                    <input
                        type="tel" placeholder="000000" value={pin} onChange={e => setPin(e.target.value)}
                        className="w-full p-4 rounded-xl bg-white border-2 border-white/50 text-slate-800 text-center text-2xl font-mono focus:outline-none focus:border-pastel-3 transition-all placeholder-slate-300 shadow-inner"
                    />
                </div>

                <div>
                    <label className="text-xs uppercase font-bold tracking-wider opacity-60 ml-2 text-slate-700">Nickname</label>
                    <input
                        type="text" placeholder="Your Name" value={name} onChange={e => setName(e.target.value)}
                        className="w-full p-4 rounded-xl bg-white border-2 border-white/50 text-slate-800 text-center text-xl font-bold focus:outline-none focus:border-pastel-3 transition-all placeholder-slate-300 shadow-inner"
                    />
                </div>

                <div className="flex flex-col items-center mt-2">
                    <p className="mb-3 font-bold opacity-60 text-sm uppercase tracking-widest text-slate-700">Avatar</p>
                    <button
                        onClick={() => setShowAvatars(!showAvatars)}
                        className="text-6xl bg-white p-6 rounded-full border-4 border-white hover:border-pastel-2 transition-colors active:scale-95 shadow-lg"
                    >
                        {avatar}
                    </button>

                    <AnimatePresence>
                        {showAvatars && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                                className="grid grid-cols-4 gap-2 mt-6 p-4 bg-white/80 rounded-xl w-full border-2 border-white"
                            >
                                {AVATARS.map(a => (
                                    <button
                                        key={a} onClick={() => { setAvatar(a); setShowAvatars(false); }}
                                        className="text-3xl p-2 hover:bg-black/5 rounded-lg transition-colors"
                                    >
                                        {a}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <button onClick={onJoin} className="bg-slate-800 text-white w-full py-4 rounded-xl font-black text-xl mt-4 shadow-xl active:scale-95 transition-transform hover:bg-slate-900">
                    JOIN GAME
                </button>

                <a href="/host" className="block w-full mt-4 bg-white/50 text-slate-600 py-3 rounded-xl font-bold text-lg text-center shadow-sm hover:bg-white hover:text-slate-800 transition-colors uppercase tracking-widest border border-white">
                    Host a Game
                </a>
            </div>
        </motion.div>
    );
}

function WaitingView({ msg, nickname, avatar, score }) {
    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen p-8 text-center"
        >
            <p className="text-2xl font-bold mb-12 animate-pulse text-slate-800 tracking-widest uppercase">{msg || "YOU'RE IN!"}</p>

            <div className="bg-white p-12 rounded-full mb-6 ring-8 ring-white/50 shadow-xl">
                <span className="text-8xl filter drop-shadow-sm">{avatar}</span>
            </div>
            <p className="text-5xl font-black text-slate-800 drop-shadow-sm">{nickname}</p>

            <div className="mt-16 bg-white/50 px-10 py-5 rounded-2xl border-2 border-white shadow-sm">
                <p className="text-xs opacity-60 uppercase font-bold tracking-[0.2em] mb-1 text-slate-600">SCORE</p>
                <p className="text-5xl font-mono text-slate-800 font-bold">{score}</p>
            </div>
        </motion.div>
    );
}

function GamepadView({ onSubmit }) {
    const colors = ['bg-pastel-1', 'bg-pastel-2', 'bg-pastel-3', 'bg-pastel-4'];
    const shapes = ['▲', '◆', '●', '■'];

    return (
        <div className="grid grid-cols-2 grid-rows-2 h-screen w-full gap-4 p-4">
            {colors.map((c, i) => (
                <button
                    key={i}
                    onClick={() => onSubmit(i)}
                    className={`${c} rounded-3xl flex items-center justify-center active:scale-95 transition-all shadow-lg border-4 border-white group`}
                >
                    <span className="text-8xl text-slate-800/20 group-hover:text-slate-800/40 transition-colors">{shapes[i]}</span>
                </button>
            ))}
        </div>
    );
}

function ResultView({ correct, points, score }) {
    return (
        <motion.div
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
            className={`min-h-screen flex flex-col items-center justify-center relative overflow-hidden`}
        >
            <div className={`absolute inset-0 ${correct ? 'bg-pastel-2' : 'bg-pastel-4'}`} />

            <div className="z-10 flex flex-col items-center">
                <div className="bg-white rounded-full p-8 mb-8 shadow-2xl transform scale-125 border-4 border-white">
                    <span className="text-8xl">{correct ? "🎉" : "😅"}</span>
                </div>
                <h1 className="text-6xl font-black mb-4 tracking-wider italic text-slate-800">{correct ? "YAY!" : "OOPS"}</h1>
                {correct && <p className="text-6xl font-bold mb-12 text-slate-700">+{points}</p>}
                {!correct && <p className="text-2xl font-bold mb-12 text-slate-700/80">Next one is yours!</p>}

                <div className="bg-white/40 px-12 py-6 rounded-2xl backdrop-blur-xl border border-white shadow-xl">
                    <p className="opacity-60 text-xs uppercase font-bold text-center tracking-[0.2em] mb-2 text-slate-800">Total Score</p>
                    <p className="text-6xl font-mono text-center font-bold text-slate-800">{score}</p>
                </div>
            </div>
        </motion.div>
    );
}
