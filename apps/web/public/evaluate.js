/**
 * Self-run evaluation: times each task, scores the System Usability Scale and builds one message
 * for the participant to send back. Everything stays in this browser (localStorage) until they
 * send it themselves. Served at /evaluate.html.
 */
(function () {
  'use strict';

  var KEY = 'sabaq.evaluation.v1';

  var BEFORE = [
    { id: 'B1', text: 'Find what is due next across all your courses.' },
    { id: 'B2', text: 'Find the file-naming rule for your most recent lab or assignment.' },
    { id: 'B3', text: "Find all of this week's deadlines, then everything due this month." },
    { id: 'B4', text: 'Plan two hours of study for one task, then move it to another time.' },
    { id: 'B5', text: 'Find the latest announcements you have not read yet.' },
    { id: 'B6', text: 'Find one specific old message or rule by searching for it.' },
  ];

  var TASKS = [
    { id: 'T1', text: 'On Today, find what is due next.' },
    { id: 'T2', text: 'Open that task and find the exact file name you must use to submit it.' },
    {
      id: 'T3',
      text: "On the Timeline, find this week's deadlines, then switch to the month view.",
    },
    {
      id: 'T4',
      text: 'In the Planner, plan two hours of study for a task, then move it to another time.',
    },
    { id: 'T5', text: 'In the Inbox, read the unread announcements.' },
    { id: 'T6', text: 'Join or create a study group.' },
    { id: 'T7', text: 'Change the language to Urdu and back, and switch on the dark theme.' },
    { id: 'T8', text: 'Search for something (Ctrl+K on a laptop, the search button on a phone).' },
  ];

  // The System Usability Scale (Brooke, 1996), in plain wording.
  var SUS = [
    'I think I would like to use Sabaq often.',
    'I found Sabaq unnecessarily complicated.',
    'I thought Sabaq was easy to use.',
    'I think I would need help from a technical person to use Sabaq.',
    'I found the different parts of Sabaq worked well together.',
    'I thought there was too much inconsistency in Sabaq.',
    'I think most people would learn to use Sabaq very quickly.',
    'I found Sabaq very awkward to use.',
    'I felt very confident using Sabaq.',
    'I needed to learn a lot of things before I could get going with Sabaq.',
  ];

  var state = load();

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '') || { fields: {}, tasks: {}, sus: {} };
    } catch {
      return { fields: {}, tasks: {}, sus: {} };
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* Private mode: answers simply are not kept between visits. */
    }
  }

  function el(tag, attributes, children) {
    var node = document.createElement(tag);
    Object.keys(attributes || {}).forEach(function (name) {
      if (name === 'text') node.textContent = attributes[name];
      else node.setAttribute(name, attributes[name]);
    });
    (children || []).forEach(function (child) {
      node.appendChild(child);
    });
    return node;
  }

  function seconds(ms) {
    return Math.round(ms / 1000);
  }

  function describe(record) {
    if (!record) return 'Not started';
    if (record.end === undefined) return 'Started… press Done when finished';
    return (
      (record.ok ? 'Done' : "Couldn't do it") + ' in ' + seconds(record.end - record.start) + ' s'
    );
  }

  function renderTask(container, task) {
    var status = el('span', { class: 'status', role: 'status' });
    function refresh() {
      var record = state.tasks[task.id];
      status.textContent = describe(record);
      status.className =
        'status' + (record && record.end !== undefined ? (record.ok ? ' ok' : ' bad') : '');
    }
    function finish(ok) {
      var record = state.tasks[task.id];
      if (!record) return;
      record.end = Date.now();
      record.ok = ok;
      save();
      refresh();
    }
    var start = el('button', { type: 'button', text: 'Start' });
    start.addEventListener('click', function () {
      state.tasks[task.id] = { start: Date.now() };
      save();
      refresh();
    });
    var done = el('button', { type: 'button', class: 'primary', text: 'Done' });
    done.addEventListener('click', function () {
      finish(true);
    });
    var failed = el('button', { type: 'button', text: "Couldn't" });
    failed.addEventListener('click', function () {
      finish(false);
    });
    container.appendChild(
      el('div', { class: 'card' }, [
        el('p', {}, [el('strong', { text: task.id + ' · ' }), document.createTextNode(task.text)]),
        start,
        done,
        failed,
        el('div', {}, [status]),
      ]),
    );
    refresh();
  }

  function renderSus(container) {
    SUS.forEach(function (statement, index) {
      var name = 'sus' + (index + 1);
      var scale = el('div', { class: 'scale' });
      for (var value = 1; value <= 5; value += 1) {
        var input = el('input', { type: 'radio', name: name, value: String(value) });
        if (state.sus[name] === value) input.checked = true;
        input.addEventListener('change', function (event) {
          state.sus[event.target.name] = Number(event.target.value);
          save();
        });
        scale.appendChild(el('label', {}, [input, document.createTextNode(String(value))]));
      }
      container.appendChild(
        el('div', { class: 'card' }, [
          el('fieldset', {}, [
            el('legend', { text: index + 1 + '. ' + statement }),
            scale,
            el('div', { class: 'ends' }, [
              el('span', { text: 'Strongly disagree' }),
              el('span', { text: 'Strongly agree' }),
            ]),
          ]),
        ]),
      );
    });
  }

  /** The SUS score from 0 to 100, or null until every statement is answered. */
  function susScore() {
    var total = 0;
    for (var i = 1; i <= 10; i += 1) {
      var answer = state.sus['sus' + i];
      if (!answer) return null;
      total += i % 2 === 1 ? answer - 1 : 5 - answer;
    }
    return total * 2.5;
  }

  function bindFields() {
    document.querySelectorAll('[data-save]').forEach(function (field) {
      var saved = state.fields[field.id];
      if (field.type === 'checkbox') field.checked = Boolean(saved);
      else if (saved !== undefined) field.value = saved;
      field.addEventListener(
        field.tagName === 'SELECT' || field.type === 'checkbox' ? 'change' : 'input',
        function () {
          state.fields[field.id] = field.type === 'checkbox' ? field.checked : field.value;
          save();
        },
      );
    });
  }

  function value(id) {
    var saved = state.fields[id];
    return saved === undefined || saved === '' ? '—' : String(saved).trim();
  }

  function taskLines(list) {
    return list.map(function (task) {
      var record = state.tasks[task.id];
      var result =
        record && record.end !== undefined
          ? (record.ok ? 'done' : 'not done') + ', ' + seconds(record.end - record.start) + ' s'
          : 'skipped';
      return task.id + ': ' + result;
    });
  }

  function message() {
    var sus = susScore();
    var answers = [];
    for (var i = 1; i <= 10; i += 1) answers.push(state.sus['sus' + i] || '-');
    return [
      'Sabaq evaluation · ' + value('code'),
      'Device: ' + value('device') + ' · Background: ' + value('background'),
      'Usual tools: ' + value('tools'),
      '',
      'Usual way (B1-B6 pair with T1, T2, T3, T4, T5, T8):',
      taskLines(BEFORE).join('\n'),
      '',
      'Sabaq:',
      taskLines(TASKS).join('\n'),
      '',
      'SUS answers: ' + answers.join(' ') + ' · score ' + (sus === null ? 'incomplete' : sus),
      '',
      'Liked: ' + value('liked'),
      'Problems: ' + value('problems'),
      'Suggestions: ' + value('suggestions'),
      'Rating: ' + value('rating') + '/10 · ' + value('why'),
      'Anonymous in report: ' + (state.fields.anonymous ? 'yes' : 'no'),
    ].join('\n');
  }

  BEFORE.forEach(function (task) {
    renderTask(document.getElementById('before'), task);
  });
  TASKS.forEach(function (task) {
    renderTask(document.getElementById('tasks'), task);
  });
  renderSus(document.getElementById('sus'));
  bindFields();

  var out = document.getElementById('out');
  var share = document.getElementById('share');
  var copy = document.getElementById('copy');
  var copied = document.getElementById('copied');

  document.getElementById('make').addEventListener('click', function () {
    out.textContent = message();
    out.hidden = false;
    copy.hidden = false;
    share.hidden = typeof navigator.share !== 'function';
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  share.addEventListener('click', function () {
    navigator.share({ text: out.textContent }).catch(function () {
      /* Cancelled. */
    });
  });
  copy.addEventListener('click', function () {
    navigator.clipboard.writeText(out.textContent).then(
      function () {
        copied.textContent = 'Copied. Paste it into WhatsApp.';
      },
      function () {
        copied.textContent = 'Select the text below and copy it.';
      },
    );
  });
  document.getElementById('reset').addEventListener('click', function () {
    if (!window.confirm('Clear every answer on this page?')) return;
    localStorage.removeItem(KEY);
    window.location.reload();
  });
})();
