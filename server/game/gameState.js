class GameState {
    constructor() {
        this.games = new Map(); // pin -> game object
    }

    createGame(hostSocketId) {
        const pin = Math.floor(100000 + Math.random() * 900000).toString();
        // Ensure uniqueness (simple check)
        if (this.games.has(pin)) return this.createGame(hostSocketId);

        this.games.set(pin, {
            pin,
            hostSocketId,
            hostSecret: Math.random().toString(36).substring(7), // Simple secret
            players: new Map(), // socketId -> { nickname, score, answer, avatar }
            status: 'LOBBY', // LOBBY, QUESTION, LEADERBOARD, FINISHED
            currentQuestionIndex: -1,
            questions: [],
            startTime: null,
            lastActivity: Date.now(),
            answerCounts: [0, 0, 0, 0] // Track answers per option
        });
        return { pin, secret: this.games.get(pin).hostSecret };
    }

    reconnectHost(pin, secret, newSocketId) {
        const game = this.games.get(pin);
        if (game && game.hostSecret === secret) {
            game.hostSocketId = newSocketId;
            return { success: true, game };
        }
        return { success: false };
    }

    joinGame(pin, playerSocketId, nickname, avatar) {
        const game = this.games.get(pin);
        if (!game) return { error: 'Game not found' };
        if (game.status !== 'LOBBY') return { error: 'Game already started' };

        // Check for duplicate nicknames
        for (const p of game.players.values()) {
            if (p.nickname === nickname) return { error: 'Nickname taken' };
        }

        game.players.set(playerSocketId, {
            id: playerSocketId,
            nickname,
            avatar: avatar || '😊',
            score: 0,
            lastAnswerCorrect: false,
            lastScoreAdded: 0
        });
        return { success: true, game };
    }

    getGame(pin) {
        return this.games.get(pin);
    }

    getGameByHost(socketId) {
        for (const game of this.games.values()) {
            if (game.hostSocketId === socketId) return game;
        }
        return null;
    }

    getGameByPlayer(socketId) {
        for (const game of this.games.values()) {
            if (game.players.has(socketId)) return game;
        }
        return null;
    }

    removePlayer(socketId) {
        let gamePin = null;
        for (const [pin, game] of this.games) {
            if (game.hostSocketId === socketId) {
                // Host left - destroy game? Or keep it? 
                // For simplicity, destroy game
                this.games.delete(pin);
                return { type: 'HOST', pin, game };
            }
            if (game.players.has(socketId)) {
                game.players.delete(socketId);
                gamePin = pin;
                return { type: 'PLAYER', pin, game };
            }
        }
        return null;
    }
    recordAnswer(pin, playerSocketId, answerIndex) {
        const game = this.games.get(pin);
        if (!game) return { error: 'Game not found' };

        if (game.status !== 'QUESTION') return { error: 'Not in question phase' };

        const player = game.players.get(playerSocketId);
        if (!player) return { error: 'Player not found' };

        const question = game.questions[game.currentQuestionIndex];
        const isCorrect = answerIndex === question.correctIndex;
        let points = 0;

        if (isCorrect) {
            points = 1000 + Math.floor(Math.random() * 500);
        }

        player.score += points;
        player.lastScoreAdded = points;
        player.lastAnswerCorrect = isCorrect;

        if (game.answerCounts[answerIndex] !== undefined) {
            game.answerCounts[answerIndex]++;
        }

        return { success: true, points, isCorrect };
    }
}

module.exports = new GameState();
