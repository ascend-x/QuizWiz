const gameState = require('../game/gameState');
const questionsData = require('../game/data');

module.exports = (io, socket, ADMIN_TOKEN) => {
    // HOST EVENTS
    socket.on('host:createGame', (password) => {
        if (password !== ADMIN_TOKEN) {
            socket.emit('error', { message: "Invalid Admin Password" });
            return;
        }

        const { pin, secret } = gameState.createGame(socket.id);
        socket.join(pin);
        socket.emit('game:created', { pin, secret });
        console.log(`Game created: ${pin}`);
    });

    socket.on('host:reconnect', ({ pin, secret }) => {
        const result = gameState.reconnectHost(pin, secret, socket.id);
        if (result.success) {
            socket.join(pin);
            socket.emit('game:reconnected', {
                game: {
                    pin: result.game.pin,
                    status: result.game.status,
                    players: Array.from(result.game.players.values()),
                    currentQuestion: result.game.questions[result.game.currentQuestionIndex]
                }
            });
        } else {
            socket.emit('error', { message: "Could not reconnect" });
        }
    });

    socket.on('game:start', () => {
        const game = gameState.getGameByHost(socket.id);
        if (game) {
            game.status = 'QUESTION';
            game.questions = questionsData; // Load data
            game.currentQuestionIndex = 0;
            io.to(game.pin).emit('game:started');

            sendQuestion(io, game);
        }
    });

    socket.on('host:endQuestion', () => {
        const game = gameState.getGameByHost(socket.id);
        if (game && game.status === 'QUESTION') {
            game.status = 'REVEAL';
            const question = game.questions[game.currentQuestionIndex];
            io.to(game.pin).emit('game:reveal', {
                answerCounts: game.answerCounts,
                correctIndex: question.correctIndex
            });
        }
    });

    socket.on('host:nextQuestion', () => {
        const game = gameState.getGameByHost(socket.id);
        if (game) {
            game.currentQuestionIndex++;
            game.answerCounts = [0, 0, 0, 0]; // Reset counts

            if (game.currentQuestionIndex < game.questions.length) {
                game.status = 'QUESTION';
                sendQuestion(io, game);
            } else {
                game.status = 'FINISHED';
                io.to(game.pin).emit('game:finished', getLeaderboard(game));
            }
        }
    });

    socket.on('host:showLeaderboard', () => {
        const game = gameState.getGameByHost(socket.id);
        if (game) {
            game.status = 'LEADERBOARD';
            io.to(game.pin).emit('game:leaderboard', getLeaderboard(game));
        }
    });

    // PLAYER EVENTS
    socket.on('player:joinGame', ({ pin, nickname, avatar }) => {
        const result = gameState.joinGame(pin, socket.id, nickname, avatar);
        if (result.error) {
            socket.emit('error', { message: result.error });
        } else {
            socket.join(pin);
            socket.emit('player:joined', { pin, nickname, avatar });
            io.to(pin).emit('room:update', {
                playersCount: result.game.players.size,
                players: Array.from(result.game.players.values())
            });
        }
    });

    socket.on('player:answer', ({ answerIndex }) => {
        const game = gameState.getGameByPlayer(socket.id);
        if (game) {
            const result = gameState.recordAnswer(game.pin, socket.id, answerIndex);
            if (result.success) {
                socket.emit('player:answerResult', { correct: result.isCorrect, points: result.points });
            }
        }
    });

    // DISCONNECT
    socket.on('disconnect', () => {
        const result = gameState.removePlayer(socket.id);
        if (result && result.type === 'PLAYER') {
            io.to(result.pin).emit('room:update', {
                playersCount: result.game.players.size,
                players: Array.from(result.game.players.values())
            });
        }
        // Host disconnect logic handled by persistence (don't kill immediately)
    });
};

function sendQuestion(io, game) {
    const q = game.questions[game.currentQuestionIndex];
    io.to(game.hostSocketId).emit('question:new', {
        question: q.question,
        options: q.options,
        time: q.time,
        index: game.currentQuestionIndex,
        total: game.questions.length
    });
    socketIdsInRoom(io, game.pin).forEach(sid => {
        if (sid !== game.hostSocketId) {
            io.to(sid).emit('question:start', {
                count: q.options.length,
                time: q.time
            });
        }
    });
}

function getLeaderboard(game) {
    return Array.from(game.players.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
}

function socketIdsInRoom(io, roomId) {
    const room = io.sockets.adapter.rooms.get(roomId);
    if (room) return Array.from(room);
    return [];
}
