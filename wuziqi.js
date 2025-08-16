/**
 * 五子棋游戏类
 * 实现标准五子棋规则，支持人机对战
 */
class WuZiQiGame {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.boardSize = 15; // 15x15标准棋盘
        this.cellSize = 35;  // 每个格子的像素大小
        this.margin = 35;    // 棋盘边距
        this.currentPlayer = 'black'; // 当前玩家
        this.board = Array(15).fill().map(() => Array(15).fill(null)); // 棋盘状态
        this.moveHistory = []; // 走棋历史记录
        this.gameOver = false; // 游戏是否结束
        this.aiEnabled = false; // AI是否启用
        this.aiPlayer = 'white'; // AI执棋颜色
        
        // 统计信息
        this.stats = {
            blackWins: 0,
            whiteWins: 0,
            draws: 0,
            totalMoves: 0
        };

        // 加载本地存储的统计数据
        this.loadStats();
    }

    /**
     * 初始化游戏
     */
    init() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 绑定事件
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        
        // 绘制初始棋盘
        this.drawBoard();
        this.updateDisplay();
    }

    /**
     * 绘制棋盘
     */
    drawBoard() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制棋盘背景
        this.ctx.fillStyle = '#DEB887'; // 木质颜色
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i < this.boardSize; i++) {
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(this.margin + i * this.cellSize, this.margin);
            this.ctx.lineTo(this.margin + i * this.cellSize, this.margin + (this.boardSize - 1) * this.cellSize);
            this.ctx.stroke();

            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(this.margin, this.margin + i * this.cellSize);
            this.ctx.lineTo(this.margin + (this.boardSize - 1) * this.cellSize, this.margin + i * this.cellSize);
            this.ctx.stroke();
        }
        
        // 绘制天元点（中心点）
        const center = Math.floor(this.boardSize / 2);
        this.drawDot(center, center);
        
        // 绘制四个角的星位点
        const starPos = 3;
        this.drawDot(starPos, starPos);
        this.drawDot(this.boardSize - 1 - starPos, starPos);
        this.drawDot(starPos, this.boardSize - 1 - starPos);
        this.drawDot(this.boardSize - 1 - starPos, this.boardSize - 1 - starPos);
        
        // 重新绘制所有棋子
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col]) {
                    this.drawStone(col, row, this.board[row][col]);
                }
            }
        }
    }

    /**
     * 绘制星位点
     */
    drawDot(x, y) {
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(
            this.margin + x * this.cellSize,
            this.margin + y * this.cellSize,
            3, 0, 2 * Math.PI
        );
        this.ctx.fill();
    }

    /**
     * 绘制棋子
     */
    drawStone(x, y, color) {
        const centerX = this.margin + x * this.cellSize;
        const centerY = this.margin + y * this.cellSize;
        const radius = this.cellSize * 0.4;

        // 绘制棋子阴影
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(centerX + 2, centerY + 2, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        // 绘制棋子
        if (color === 'black') {
            // 黑棋渐变效果
            const gradient = this.ctx.createRadialGradient(
                centerX - radius/3, centerY - radius/3, 0,
                centerX, centerY, radius
            );
            gradient.addColorStop(0, '#666');
            gradient.addColorStop(1, '#000');
            this.ctx.fillStyle = gradient;
        } else {
            // 白棋渐变效果
            const gradient = this.ctx.createRadialGradient(
                centerX - radius/3, centerY - radius/3, 0,
                centerX, centerY, radius
            );
            gradient.addColorStop(0, '#fff');
            gradient.addColorStop(1, '#ddd');
            this.ctx.fillStyle = gradient;
        }

        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        // 白棋边框
        if (color === 'white') {
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }

        // 最后一步标记
        if (this.moveHistory.length > 0) {
            const lastMove = this.moveHistory[this.moveHistory.length - 1];
            if (lastMove.col === x && lastMove.row === y) {
                this.ctx.fillStyle = color === 'black' ? '#fff' : '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, 4, 0, 2 * Math.PI);
                this.ctx.fill();
            }
        }
    }

    /**
     * 处理鼠标点击
     */
    handleClick(event) {
        if (this.gameOver) return;
        if (this.aiEnabled && this.currentPlayer === this.aiPlayer) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // 计算点击的格子坐标
        const col = Math.round((x - this.margin) / this.cellSize);
        const row = Math.round((y - this.margin) / this.cellSize);

        // 检查坐标是否有效
        if (col >= 0 && col < this.boardSize && row >= 0 && row < this.boardSize) {
            this.makeMove(col, row);
        }
    }

    /**
     * 下棋
     */
    makeMove(col, row) {
        // 检查该位置是否已有棋子
        if (this.board[row][col] !== null) {
            this.updateStatus('该位置已有棋子！');
            return false;
        }

        // 下棋
        this.board[row][col] = this.currentPlayer;
        
        // 记录历史
        this.moveHistory.push({
            col: col,
            row: row,
            player: this.currentPlayer,
            board: this.board.map(row => [...row]) // 深拷贝棋盘状态
        });

        // 更新统计
        this.stats.totalMoves++;

        // 绘制棋子
        this.drawStone(col, row, this.currentPlayer);

        // 检查是否获胜
        if (this.checkWin(col, row)) {
            this.gameOver = true;
            this.stats[this.currentPlayer === 'black' ? 'blackWins' : 'whiteWins']++;
            this.saveStats();
            this.showWinner(this.currentPlayer);
            return true;
        }

        // 检查是否平局
        if (this.checkDraw()) {
            this.gameOver = true;
            this.stats.draws++;
            this.saveStats();
            this.showWinner('draw');
            return true;
        }

        // 切换玩家
        this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        this.updateDisplay();

        // AI自动下棋
        if (this.aiEnabled && this.currentPlayer === this.aiPlayer && !this.gameOver) {
            setTimeout(() => this.aiMove(), 500);
        }

        return true;
    }

    /**
     * 检查获胜条件
     */
    checkWin(col, row) {
        const directions = [
            [1, 0],   // 水平
            [0, 1],   // 垂直
            [1, 1],   // 主对角线
            [1, -1]   // 副对角线
        ];

        const player = this.board[row][col];

        for (let [dx, dy] of directions) {
            let count = 1; // 包括当前棋子

            // 向一个方向计数
            let r = row + dy;
            let c = col + dx;
            while (r >= 0 && r < this.boardSize && c >= 0 && c < this.boardSize && 
                   this.board[r][c] === player) {
                count++;
                r += dy;
                c += dx;
            }

            // 向相反方向计数
            r = row - dy;
            c = col - dx;
            while (r >= 0 && r < this.boardSize && c >= 0 && c < this.boardSize && 
                   this.board[r][c] === player) {
                count++;
                r -= dy;
                c -= dx;
            }

            if (count >= 5) {
                return true;
            }
        }

        return false;
    }

    /**
     * 检查是否平局
     */
    checkDraw() {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === null) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * AI下棋
     */
    aiMove() {
        const move = this.getBestMove();
        if (move) {
            this.makeMove(move.col, move.row);
        }
    }

    /**
     * 获取AI最佳落子位置
     */
    getBestMove() {
        // 简单的AI策略：
        // 1. 如果能获胜，直接获胜
        // 2. 如果对手能获胜，阻止对手
        // 3. 否则选择评分最高的位置

        const opponent = this.aiPlayer === 'black' ? 'white' : 'black';
        
        // 检查是否能获胜
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === null) {
                    this.board[row][col] = this.aiPlayer;
                    if (this.checkWin(col, row)) {
                        this.board[row][col] = null;
                        return { col, row };
                    }
                    this.board[row][col] = null;
                }
            }
        }

        // 检查是否需要阻止对手获胜
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === null) {
                    this.board[row][col] = opponent;
                    if (this.checkWin(col, row)) {
                        this.board[row][col] = null;
                        return { col, row };
                    }
                    this.board[row][col] = null;
                }
            }
        }

        // 选择评分最高的位置
        let bestScore = -1;
        let bestMove = null;

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === null) {
                    const score = this.evaluatePosition(col, row);
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = { col, row };
                    }
                }
            }
        }

        return bestMove;
    }

    /**
     * 评估位置分数
     */
    evaluatePosition(col, row) {
        let score = 0;
        
        // 中心位置加分
        const center = Math.floor(this.boardSize / 2);
        const distanceFromCenter = Math.abs(col - center) + Math.abs(row - center);
        score += (this.boardSize - distanceFromCenter) * 2;

        // 检查周围是否有己方棋子
        const directions = [
            [1, 0], [0, 1], [1, 1], [1, -1]
        ];

        for (let [dx, dy] of directions) {
            let aiCount = 0;
            let opponentCount = 0;
            
            // 检查两个方向
            for (let dir of [-1, 1]) {
                for (let i = 1; i <= 4; i++) {
                    const newRow = row + dy * dir * i;
                    const newCol = col + dx * dir * i;
                    
                    if (newRow < 0 || newRow >= this.boardSize || 
                        newCol < 0 || newCol >= this.boardSize) {
                        break;
                    }
                    
                    if (this.board[newRow][newCol] === this.aiPlayer) {
                        aiCount++;
                    } else if (this.board[newRow][newCol] !== null) {
                        opponentCount++;
                        break;
                    } else {
                        break;
                    }
                }
            }
            
            // 根据连子数量加分
            if (aiCount > 0) {
                score += aiCount * aiCount * 10;
            }
            if (opponentCount > 0) {
                score += opponentCount * opponentCount * 5;
            }
        }

        return score;
    }

    /**
     * 悔棋
     */
    undoMove() {
        if (this.moveHistory.length === 0) {
            this.updateStatus('没有可以悔棋的步数');
            return;
        }

        // 如果是AI模式，需要悔两步
        const steps = this.aiEnabled ? 2 : 1;
        
        for (let i = 0; i < steps && this.moveHistory.length > 0; i++) {
            this.moveHistory.pop();
            this.stats.totalMoves = Math.max(0, this.stats.totalMoves - 1);
        }

        if (this.moveHistory.length > 0) {
            // 恢复到上一步的棋盘状态
            const lastMove = this.moveHistory[this.moveHistory.length - 1];
            this.board = lastMove.board.map(row => [...row]);
            this.currentPlayer = lastMove.player === 'black' ? 'white' : 'black';
        } else {
            // 如果没有历史记录，重置棋盘
            this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
            this.currentPlayer = 'black';
        }

        this.gameOver = false;
        this.drawBoard();
        this.updateDisplay();
        this.updateStatus('已悔棋');
    }

    /**
     * 重新开始游戏
     */
    resetGame() {
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
        this.currentPlayer = 'black';
        this.moveHistory = [];
        this.gameOver = false;

        this.drawBoard();
        this.updateDisplay();
        this.updateStatus('游戏重新开始，黑棋先手');
    }

    /**
     * 切换AI模式
     */
    toggleAI() {
        this.aiEnabled = !this.aiEnabled;
        const btn = event.target;
        
        if (this.aiEnabled) {
            btn.textContent = '人人对战';
            btn.className = 'btn btn-secondary';
            this.updateStatus('AI模式已启用，你执黑棋');
            
            // 如果当前是白棋回合且游戏未结束，AI自动下棋
            if (this.currentPlayer === this.aiPlayer && !this.gameOver) {
                setTimeout(() => this.aiMove(), 500);
            }
        } else {
            btn.textContent = 'AI对战';
            btn.className = 'btn btn-success';
            this.updateStatus('AI模式已关闭');
        }
    }

    /**
     * 显示获胜者
     */
    showWinner(winner) {
        const overlay = document.getElementById('overlay');
        const announcement = document.getElementById('winnerAnnouncement');
        const winnerText = document.getElementById('winnerText');

        if (winner === 'draw') {
            winnerText.textContent = '🤝 平局！';
            winnerText.style.color = '#ffc107';
        } else {
            const winnerName = winner === 'black' ? '黑棋' : '白棋';
            winnerText.textContent = `🎉 ${winnerName}获胜！`;
            winnerText.style.color = winner === 'black' ? '#333' : '#666';
        }

        overlay.style.display = 'block';
        announcement.style.display = 'block';
        
        this.updateDisplay();
    }

    /**
     * 关闭获胜对话框
     */
    closeWinnerDialog() {
        document.getElementById('overlay').style.display = 'none';
        document.getElementById('winnerAnnouncement').style.display = 'none';
    }

    /**
     * 更新显示信息
     */
    updateDisplay() {
        this.updatePlayerDisplay();
        this.updateStats();
    }

    /**
     * 更新玩家显示
     */
    updatePlayerDisplay() {
        const blackPlayer = document.getElementById('blackPlayer');
        const whitePlayer = document.getElementById('whitePlayer');

        blackPlayer.classList.remove('current-player');
        whitePlayer.classList.remove('current-player');

        if (!this.gameOver) {
            if (this.currentPlayer === 'black') {
                blackPlayer.classList.add('current-player');
            } else {
                whitePlayer.classList.add('current-player');
            }
        }
    }

    /**
     * 更新状态信息
     */
    updateStatus(message) {
        const statusElement = document.getElementById('gameStatus');
        if (message) {
            statusElement.textContent = message;
        } else if (this.gameOver) {
            statusElement.textContent = '游戏结束';
        } else {
            const playerName = this.currentPlayer === 'black' ? '黑棋' : '白棋';
            const aiInfo = this.aiEnabled && this.currentPlayer === this.aiPlayer ? '(AI)' : '';
            statusElement.textContent = `${playerName}${aiInfo}下棋`;
        }
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        document.getElementById('blackWins').textContent = this.stats.blackWins;
        document.getElementById('whiteWins').textContent = this.stats.whiteWins;
        document.getElementById('draws').textContent = this.stats.draws;
        document.getElementById('totalMoves').textContent = this.stats.totalMoves;
    }

    /**
     * 保存统计数据到本地存储
     */
    saveStats() {
        localStorage.setItem('wuziqi_stats', JSON.stringify(this.stats));
    }

    /**
     * 从本地存储加载统计数据
     */
    loadStats() {
        const saved = localStorage.getItem('wuziqi_stats');
        if (saved) {
            this.stats = { ...this.stats, ...JSON.parse(saved) };
        }
    }
}