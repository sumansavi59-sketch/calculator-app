
const resultEl = document.getElementById('result');
const expressionEl = document.getElementById('expression');
const historyListEl = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistory');
const themeToggleBtn = document.getElementById('themeToggle');
const themeIconEl = document.getElementById('themeIcon');

const state = {
  current: '0',      
  previous: null,     
  operator: null,    
  resetNext: false,   
  justCalculated: false, 
  hasError: false    
};

const MAX_DIGITS = 15;

const history = []; 
const MAX_HISTORY = 20;

const OPERATOR_SYMBOLS = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷'
};

function calculate(a, b, operator) {
  switch (operator) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/':
      if (b === 0) return 'ERROR_DIVIDE_BY_ZERO';
      return a / b;
    default:
      return NaN;
  }
}

function formatNumber(value) {
  if (typeof value === 'string') return value; 
  if (!Number.isFinite(value)) return 'Error';

  
  const rounded = parseFloat(value.toPrecision(12));

  if (Math.abs(rounded) >= 1e15 || (Math.abs(rounded) < 1e-9 && rounded !== 0)) {
    return rounded.toExponential(6);
  }
  return String(rounded);
}

function updateDisplay() {
  resultEl.textContent = state.current;
  resultEl.classList.toggle('error', state.hasError);

  if (state.previous !== null && state.operator) {
    expressionEl.textContent = `${state.previous} ${OPERATOR_SYMBOLS[state.operator]}`;
  } else {
    expressionEl.textContent = '';
  }

  
  document.querySelectorAll('.key.op').forEach(btn => btn.classList.remove('active'));
  if (state.operator && state.resetNext) {
    const activeBtn = document.querySelector(`.key.op[data-op="${state.operator}"]`);
    if (activeBtn) activeBtn.classList.add('active');
  }
}

function showError(message) {
  state.current = message;
  state.hasError = true;
  state.previous = null;
  state.operator = null;
  state.resetNext = true;
  updateDisplay();
}


function inputDigit(digit) {

  if (state.hasError) clearAll(false);

  if (state.justCalculated && !state.operator) {
    
    state.current = digit;
    state.previous = null;
    state.justCalculated = false;
    state.resetNext = false;
    return;
  }

  if (state.resetNext) {
    state.current = digit;
    state.resetNext = false;
    return;
  }


  if (state.current === '-0') {
    state.current = '-' + digit;
    return;
  }


  const digitCount = state.current.replace(/[-.]/g, '').length;
  if (digitCount >= MAX_DIGITS) return;

  state.current = state.current === '0' ? digit : state.current + digit;
}

function inputDecimal() {
  if (state.hasError) clearAll(false);

  if (state.resetNext) {
    state.current = '0.';
    state.resetNext = false;
    return;
  }
  if (state.justCalculated && !state.operator) {
    state.current = '0.';
    state.justCalculated = false;
    return;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
  }
}

function inputOperator(nextOperator) {
  if (state.hasError) return;

  
  if (state.operator && state.resetNext) {
    state.operator = nextOperator;
    updateDisplay();
    return;
  }

  if (state.operator && state.previous !== null) {
    const outcome = performPendingCalculation();
    if (outcome === false) return; // division by zero was handled
  } else {
    state.previous = state.current;
  }

  state.operator = nextOperator;
  state.resetNext = true;
  state.justCalculated = false;
}

function performPendingCalculation() {
  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);
  const result = calculate(a, b, state.operator);

  if (result === 'ERROR_DIVIDE_BY_ZERO') {
    showError('Cannot divide by zero');
    return false;
  }

  state.current = formatNumber(result);
  state.previous = state.current;
  return true;
}

function inputEquals() {
  if (state.hasError) return;
  if (!state.operator || state.previous === null) return; // nothing to calculate

  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);
  const result = calculate(a, b, state.operator);

  if (result === 'ERROR_DIVIDE_BY_ZERO') {
    showError('Cannot divide by zero');
    return;
  }

  const expressionText =
    `${state.previous} ${OPERATOR_SYMBOLS[state.operator]} ${state.current}`;
  const resultText = formatNumber(result);

  addToHistory(expressionText, resultText);

  state.current = resultText;
  state.previous = null;
  state.operator = null;
  state.resetNext = false;
  state.justCalculated = true;
}


function inputPercent() {
  if (state.hasError) return;
  const value = parseFloat(state.current) / 100;
  state.current = formatNumber(value);
  state.resetNext = false;
}

function inputSign() {
  if (state.hasError) return;


  if (state.resetNext && state.operator) {
    state.current = '-0';
    state.resetNext = false;
    return;
  }
  if (state.current === '0') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
}

function inputDelete() {
  if (state.hasError) {
    clearAll(false);
    return;
  }
  if (state.resetNext || state.justCalculated) return; // nothing typed to delete

  if (state.current.length > 1) {
    state.current = state.current.slice(0, -1);
    // "-" alone or "-0" is not a valid number, so reset to 0
    if (state.current === '-' || state.current === '') {
      state.current = '0';
    }
  } else {
    state.current = '0';
  }
}

function clearAll(render = true) {
  state.current = '0';
  state.previous = null;
  state.operator = null;
  state.resetNext = false;
  state.justCalculated = false;
  state.hasError = false;
  if (render) updateDisplay();
}



function addToHistory(expression, result) {
  history.unshift({ expression, result });
  if (history.length > MAX_HISTORY) history.pop();
  renderHistory();
}

function renderHistory() {
  historyListEl.innerHTML = '';

  if (history.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'history-empty';
    empty.textContent = 'No calculations yet';
    historyListEl.appendChild(empty);
    return;
  }

  history.forEach(item => {
    const li = document.createElement('li');

    const expr = document.createElement('div');
    expr.className = 'h-expr';
    expr.textContent = item.expression + ' =';

    const res = document.createElement('div');
    res.className = 'h-result';
    res.textContent = item.result;

    li.appendChild(expr);
    li.appendChild(res);

    li.addEventListener('click', () => {
      state.current = item.result;
      state.previous = null;
      state.operator = null;
      state.resetNext = false;
      state.justCalculated = true;
      state.hasError = false;
      updateDisplay();
    });

    historyListEl.appendChild(li);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  history.length = 0;
  renderHistory();
});


function flashKey(button) {
  button.classList.add('pressed');
  setTimeout(() => button.classList.remove('pressed'), 120);
}

function handleCommand(command) {
  switch (command.type) {
    case 'digit':     inputDigit(command.value); break;
    case 'decimal':   inputDecimal(); break;
    case 'operator':  inputOperator(command.value); break;
    case 'equals':    inputEquals(); break;
    case 'clear':     clearAll(); return;      
    case 'delete':    inputDelete(); break;
    case 'percent':   inputPercent(); break;
    case 'sign':      inputSign(); break;
  }
  updateDisplay();
}


document.querySelectorAll('.key').forEach(button => {
  button.addEventListener('click', () => {
    flashKey(button);

    if (button.dataset.num !== undefined) {
      handleCommand({ type: 'digit', value: button.dataset.num });
    } else if (button.dataset.op) {
      handleCommand({ type: 'operator', value: button.dataset.op });
    } else {
      const action = button.dataset.action;
      const map = {
        decimal: 'decimal',
        equals: 'equals',
        clear: 'clear',
        delete: 'delete',
        percent: 'percent',
        sign: 'sign'
      };
      if (map[action]) handleCommand({ type: map[action] });
    }
  });
});

const KEY_MAP = {
  '0': { type: 'digit', value: '0' },
  '1': { type: 'digit', value: '1' },
  '2': { type: 'digit', value: '2' },
  '3': { type: 'digit', value: '3' },
  '4': { type: 'digit', value: '4' },
  '5': { type: 'digit', value: '5' },
  '6': { type: 'digit', value: '6' },
  '7': { type: 'digit', value: '7' },
  '8': { type: 'digit', value: '8' },
  '9': { type: 'digit', value: '9' },
  '+': { type: 'operator', value: '+' },
  '-': { type: 'operator', value: '-' },
  '*': { type: 'operator', value: '*' },
  '/': { type: 'operator', value: '/' },
  '.': { type: 'decimal' },
  ',': { type: 'decimal' },
  'Enter': { type: 'equals' },
  '=': { type: 'equals' },
  'Escape': { type: 'clear' },
  'c': { type: 'clear' },
  'C': { type: 'clear' },
  'Backspace': { type: 'delete' },
  '%': { type: 'percent' }
};

function buttonForKey(key) {
  if (/^[0-9]$/.test(key)) return document.querySelector(`.key[data-num="${key}"]`);
  if (['+', '-', '*', '/'].includes(key)) return document.querySelector(`.key.op[data-op="${key}"]`);
  if (key === '.' || key === ',') return document.querySelector('.key[data-action="decimal"]');
  if (key === 'Enter' || key === '=') return document.querySelector('.key[data-action="equals"]');
  if (key === 'Escape' || key.toLowerCase() === 'c') return document.querySelector('.key[data-action="clear"]');
  if (key === 'Backspace') return document.querySelector('.key[data-action="delete"]');
  if (key === '%') return document.querySelector('.key[data-action="percent"]');
  return null;
}

document.addEventListener('keydown', event => {
  
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const command = KEY_MAP[event.key];
  if (!command) return;

  event.preventDefault();
  handleCommand(command);

  const btn = buttonForKey(event.key);
  if (btn) flashKey(btn);
});

const THEME_KEY = 'codealpha-calc-theme';

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.body.classList.toggle('light', isLight);
  themeIconEl.textContent = isLight ? '☀️' : '🌙';
}

function loadTheme() {
  
  try {
    return localStorage.getItem(THEME_KEY) || 'dark';
  } catch (error) {
    return 'dark';
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    
  }
}

themeToggleBtn.addEventListener('click', () => {
  const isLight = document.body.classList.contains('light');
  const next = isLight ? 'dark' : 'light';
  applyTheme(next);
  saveTheme(next);
});


applyTheme(loadTheme());
renderHistory();
updateDisplay();