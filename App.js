import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, 
  Dimensions, StatusBar
} from 'react-native';


const COLORS = {
  background: '#ebf9ff',
  primary: '#B8D4E3',
  secondary: '#FBC8D5',
  accent: '#C5E8B7',
  accentLight: '#DDF3D5',
  text: '#6B5B7B',
  textLight: '#9B8BAF',
  xColor: '#F5A0B0',
  oColor: '#85C1E8',
  boardBg: '#FFFFFF',
  cellBorder: '#E8D5F5',
  cellEmpty: '#F9F5FF',
  white: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.5)',
};

const WINNING_COMBOS = [
  [0,1,2], [3,4,5], [6,7,8],
  [0,3,6], [1,4,7], [2,5,8],
  [0,4,8], [2,4,6],
];

function createInitialState() {
  return {
    board: Array(9).fill(null),
    currentPlayer: 'X',
    winner: null,
  };
}

function createInitialWins() {
  return { X: 0, O: 0 };
}

function checkWinner(board) {
  for (const c of WINNING_COMBOS) {
    const [a, b, x] = c;
    if (board[a] && board[a] === board[b] && board[a] === board[x]) return board[a];
  }
  return null;
}

function isBoardFull(board) {
  return board.every(cell => cell !== null);
}


function processMove(state, index) {
  const player = state.currentPlayer;
  const opponent = player === 'X' ? 'O' : 'X';
  const newBoard = [...state.board];

  const fullBeforeMove = isBoardFull(state.board);

  if (!fullBeforeMove) {
    // FASE NORMAL
    if (newBoard[index] !== null) return null;
    newBoard[index] = player;
  } else {
    // FASE DESEMPATE
    if (newBoard[index] !== opponent) return null;
    newBoard[index] = player;
  }

  const winner = checkWinner(newBoard);
  return {
    board: newBoard,
    currentPlayer: winner ? null : opponent,
    winner,
  };
}


const CELL_SIZE = Dimensions.get('window').width * 0.12 > 100 ? 100 : Dimensions.get('window').width * 0.28;

function Cell({ value, onPress, disabled, isWinningCell, canSubstitute }) {
  return (
    <TouchableOpacity
      style={[
        st.cell, 
        isWinningCell && st.cellWin, 
        value === null && st.cellEmpty,
        canSubstitute && st.cellSubeable
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      {value && <Text style={[st.mark, value === 'X' ? st.xMark : st.oMark]}>{value}</Text>}
    </TouchableOpacity>
  );
}

function Board({ board, winner, onCellPress, currentPlayer }) {
  const wc = getWinningCells(winner, board);
  const full = isBoardFull(board) && !winner;
  const opponent = currentPlayer === 'X' ? 'O' : 'X';

  return (
    <View style={st.grid}>
      {board.map((v, i) => {
        const canSubstitute = full && v === opponent;
        const disabled = winner !== null || (!full && v !== null) || (full && v !== opponent);

        return (
          <Cell 
            key={i} 
            value={v} 
            onPress={() => onCellPress(i)} 
            disabled={disabled} 
            isWinningCell={wc.includes(i)}
            canSubstitute={canSubstitute}
          />
        );
      })}
    </View>
  );
}

function getWinningCells(winner, board) {
  if (!winner) return [];
  for (const c of WINNING_COMBOS) {
    const [a, b, x] = c;
    if (board[a] && board[a] === board[b] && board[a] === board[x]) return c;
  }
  return [];
}

function CelebrationOverlay({ winner, onRestart }) {
  return (
    <View style={st.coOverlay}>
      <View style={st.coCard}>
        <Text style={st.coTrophy}>🏆</Text>
        <Text style={st.coTitle}>¡Torneo Terminado!</Text>
        <Text style={st.coSub}>Jugador {winner} — 3 Victorias</Text>
        <TouchableOpacity style={st.coBtn} onPress={onRestart}>
          <Text style={st.coBtnText}>🔄 Reiniciar Todo</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}


const ROUND_RESET_DELAY = 2200;

export default function App() {
  const [gameState, setGameState] = useState(createInitialState());
  const [roundWins, setRoundWins] = useState(createInitialWins());
  const [roundWinner, setRoundWinner] = useState(null);
  const [tournamentWinner, setTournamentWinner] = useState(null);

  const winsRef = useRef(roundWins);
  const timerRef = useRef(null);

  useEffect(() => { winsRef.current = roundWins; }, [roundWins]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const startNewRound = useCallback(() => {
    setGameState(createInitialState());
    setRoundWinner(null);
  }, []);

  const handleRoundEnd = useCallback(winner => {
    setRoundWinner(winner);
    const newWins = { ...winsRef.current, [winner]: winsRef.current[winner] + 1 };
    setRoundWins(newWins);
    
    if (newWins[winner] >= 3) {
      setTournamentWinner(winner);
    } else {
      timerRef.current = setTimeout(startNewRound, ROUND_RESET_DELAY);
    }
  }, [startNewRound]);

  const handleCellPress = useCallback(index => {
    if (gameState.winner || tournamentWinner) return;
    
    const result = processMove(gameState, index);
    if (!result) return;
    
    setGameState(result);
    
    if (result.winner) {
      handleRoundEnd(result.winner);
    }
  }, [gameState, tournamentWinner, handleRoundEnd]);

  const handleResetTournament = useCallback(() => {
    setGameState(createInitialState());
    setRoundWins(createInitialWins());
    setTournamentWinner(null);
    setRoundWinner(null);
  }, []);

  const isFull = isBoardFull(gameState.board) && !gameState.winner;

  const statusMsg = (() => {
    if (tournamentWinner) return `🏆 ¡Jugador ${tournamentWinner} Campeón!`;
    if (roundWinner) return `🎉 Ronda ganada por: ${roundWinner}`;
    if (isFull) return `🔥 ¡Muerte Súbita! ${gameState.currentPlayer}: ¡Roba una pieza rival!`;
    return `🤚 Turno de: Jugador ${gameState.currentPlayer}`;
  })();

  const getStatusColor = () => {
    if (gameState.winner || tournamentWinner) return COLORS.text;
    return gameState.currentPlayer === 'X' ? COLORS.xColor : COLORS.oColor;
  };

  return (
    <SafeAreaView style={st.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={st.mainLayout}>
        <View style={st.header}>
          <Text style={st.title}>Tic-Tac-Toe</Text>
          <Text style={st.subtitle}>Edición Sin Empates</Text>
        </View>

        <View style={st.scoreboard}>
          <View style={[st.scoreBox, gameState.currentPlayer === 'X' && !gameState.winner && st.activeScoreBox]}>
            <Text style={st.scorePlayer}>Jugador X</Text>
            <Text style={st.scoreCount}>{roundWins.X}</Text>
          </View>
          <Text style={st.scoreVs}>vs</Text>
          <View style={[st.scoreBox, gameState.currentPlayer === 'O' && !gameState.winner && st.activeScoreBox]}>
            <Text style={st.scorePlayer}>Jugador O</Text>
            <Text style={st.scoreCount}>{roundWins.O}</Text>
          </View>
        </View>

        <View style={st.boardWrapper}>
          <Board 
            board={gameState.board} 
            winner={gameState.winner} 
            onCellPress={handleCellPress} 
            currentPlayer={gameState.currentPlayer}
          />
        </View>

        <View style={st.statusContainer}>
          <Text style={[st.statusText, { color: getStatusColor() }, isFull && st.statusAlert]}>
            {statusMsg}
          </Text>
          {roundWinner && !tournamentWinner && <Text style={st.roundHint}>Siguiente ronda en breve...</Text>}
        </View>

        <View style={st.actionContainer}>
          <TouchableOpacity style={st.resetBtn} onPress={handleResetTournament}>
            <Text style={st.resetBtnText}>Reiniciar Contador</Text>
          </TouchableOpacity>
        </View>
      </View>

      {tournamentWinner && (
        <CelebrationOverlay winner={tournamentWinner} onRestart={handleResetTournament} />
      )}
    </SafeAreaView>
  );
}


const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  mainLayout: { width: '100%', maxWidth: 450, paddingHorizontal: 20, alignSelf: 'center' },
  header: { alignItems: 'center', paddingTop: 20, paddingBottom: 10 },
  title: { fontSize: 32, fontWeight: '800', color: COLORS.text, marginBottom: 4, textAlign: 'center' },
  subtitle: { fontSize: 13, color: COLORS.textLight, fontWeight: '600', textAlign: 'center' },
  scoreboard: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 15, gap: 16 },
  scoreBox: { backgroundColor: COLORS.white, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 24, alignItems: 'center', minWidth: 95, elevation: 2, borderWidth: 2, borderColor: 'transparent' },
  activeScoreBox: { borderColor: COLORS.textLight },
  scorePlayer: { fontSize: 13, color: COLORS.textLight, fontWeight: '700', marginBottom: 2 },
  scoreCount: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  scoreVs: { fontSize: 16, color: COLORS.textLight, fontWeight: '600' },
  boardWrapper: { justifyContent: 'center', alignItems: 'center', paddingVertical: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: '100%' },
  cell: { width: CELL_SIZE, height: CELL_SIZE, backgroundColor: COLORS.boardBg, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.cellBorder, elevation: 2 },
  cellEmpty: { backgroundColor: COLORS.cellEmpty },
  cellWin: { borderColor: COLORS.accent, backgroundColor: COLORS.accentLight, borderWidth: 3 },
  cellSubeable: { borderColor: '#FFB3BA', borderWidth: 2.5, backgroundColor: '#FFF0F1' }, 
  mark: { fontSize: CELL_SIZE * 0.55, fontWeight: '800' },
  xMark: { color: COLORS.xColor },
  oMark: { color: COLORS.oColor },
  statusContainer: { alignItems: 'center', paddingVertical: 15, minHeight: 70 },
  statusText: { fontSize: 20, fontWeight: '800', textAlign: 'center', lineHeight: 26 },
  statusAlert: { color: '#DE7C8C', transform: [{ scale: 1.02 }] },
  roundHint: { fontSize: 13, color: COLORS.textLight, marginTop: 4, fontWeight: '500' },
  actionContainer: { alignItems: 'center', paddingTop: 10, paddingBottom: 20 },
  resetBtn: { backgroundColor: COLORS.white, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 14, borderWidth: 2, borderColor: COLORS.cellBorder },
  resetBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  coOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: COLORS.overlay, justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  coCard: { backgroundColor: COLORS.white, borderRadius: 28, paddingVertical: 36, paddingHorizontal: 32, alignItems: 'center', width: '85%', maxWidth: 360, elevation: 16, borderWidth: 3, borderColor: COLORS.accent },
  coTrophy: { fontSize: 72, marginBottom: 8 },
  coTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: 4 },
  coSub: { fontSize: 16, color: COLORS.textLight, fontWeight: '600', marginBottom: 12 },
  coMsg: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', marginBottom: 28 },
  coBtn: { backgroundColor: COLORS.accent, paddingVertical: 15, paddingHorizontal: 36, borderRadius: 18, width: '100%', alignItems: 'center' },
  coBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.text },
});