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
            setMsg("Game Over! Check the big screen.");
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
        setMsg("Answer Submitted!");
    };

    return (
        <div className="min-h-screen bg-quiz-bg text-white font-sans overflow-hidden">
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
            className="flex flex-col items-center justify-center min-h-screen p-6 gap-4"
        >
            <h1 className="text-4xl font-black mb-4 text-center">QuizWiz</h1>

            <div className="bg-white/10 p-6 rounded-2xl w-full max-w-sm backdrop-blur-md flex flex-col gap-4">
                <input
                    type="tel" placeholder="Game PIN" value={pin} onChange={e => setPin(e.target.value)}
                    className="w-full p-4 rounded-xl text-black text-center text-xl font-bold bg-white"
                />
                <input
                    type="text" placeholder="Nickname" value={name} onChange={e => setName(e.target.value)}
                    className="w-full p-4 rounded-xl text-black text-center text-xl font-bold bg-white"
                />

                <div className="flex flex-col items-center">
                    <p className="mb-2 font-bold opacity-80">Choose Avatar</p>
                    <button
                        onClick={() => setShowAvatars(!showAvatars)}
                        className="text-6xl bg-white/20 p-4 rounded-full hover:bg-white/40 transition-colors"
                    >
                        {avatar}
                    </button>

                    <AnimatePresence>
                        {showAvatars && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                                className="grid grid-cols-4 gap-2 mt-4 overflow-hidden"
                            >
                                {AVATARS.map(a => (
                                    <button
                                        key={a} onClick={() => { setAvatar(a); setShowAvatars(false); }}
                                        className="text-3xl p-2 hover:bg-white/20 rounded-lg"
                                    >
                                        {a}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <button onClick={onJoin} className="bg-black text-white w-full p-4 rounded-xl font-bold text-xl mt-4 shadow-lg active:scale-95 transition-transform">
                    Enter Game
                </button>
            </div>
            <a href="/host" className="text-white/50 text-sm mt-8 hover:text-white underline">
                Host a Game
            </a>
        </motion.div>
    );
}

function WaitingView({ msg, nickname, avatar, score }) {
    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen p-8 text-center bg-purple-900"
        >
            <p className="text-2xl font-bold mb-8 animate-pulse">{msg || "You're in!"}</p>

            <div className="bg-white/10 p-8 rounded-full mb-4 ring-4 ring-white/20">
                <span className="text-8xl">{avatar}</span>
            </div>
            <p className="text-3xl font-black">{nickname}</p>

            <div className="mt-12 bg-black/30 px-6 py-2 rounded-lg">
                <p className="text-sm opacity-70 uppercase font-bold">Current Score</p>
                <p className="text-2xl font-mono">{score}</p>
            </div>
        </motion.div>
    );
}

function GamepadView({ onSubmit }) {
    const colors = ['bg-quiz-red', 'bg-quiz-blue', 'bg-quiz-yellow', 'bg-quiz-green'];
    const shapes = ['▲', '◆', '●', '■'];

    return (
        <div className="grid grid-cols-2 grid-rows-2 h-screen w-full">
            {colors.map((c, i) => (
                <button
                    key={i}
                    onClick={() => onSubmit(i)}
                    className={`${c} flex items-center justify-center active:scale-95 transition-transform`}
                >
                    <span className="text-7xl text-white drop-shadow-md">{shapes[i]}</span>
                </button>
            ))}
        </div>
    );
}

function ResultView({ correct, points, score }) {
    return (
        <motion.div
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
            className={`min-h-screen flex flex-col items-center justify-center ${correct ? 'bg-green-600' : 'bg-red-600'}`}
        >
            <div className="bg-white rounded-full p-8 mb-8 shadow-xl">
                <span className="text-8xl">{correct ? "😃" : "😢"}</span>
            </div>
            <h1 className="text-5xl font-black mb-4 drop-shadow-md">{correct ? "Correct!" : "Incorrect"}</h1>
            {correct && <p className="text-4xl font-bold mb-8">+{points}</p>}

            <div className="mt-8 bg-black/20 px-10 py-6 rounded-xl backdrop-blur-sm">
                <p className="opacity-75 text-sm uppercase font-bold text-center">Total Score</p>
                <p className="text-5xl font-mono text-center">{score}</p>
            </div>
        </motion.div>
    );
}
