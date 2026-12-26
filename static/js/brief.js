(function () {
  'use strict';

  const tasks = {
    compare: {
      reader: 'A backend engineer integrating a jobs API',
      question: 'Can I retry a timed-out job without creating a duplicate?',
      check: 'A retry with the original key returns the same job ID. A new key creates a different job.',
      format: 'Product comparison',
      outline: 'Name both options and the constraint that decides between them. Show results side by side and give a case where the other option wins.',
      test: 'Run both options on the same input. Change one condition, repeat and record the output for each case. Attach versions and raw results.',
      next: 'Link to a runnable comparison from the page buyers open after a demo.',
      metric: 'Trial accounts that run the comparison within seven days of reading / trial accounts that read it.'
    },
    start: {
      reader: 'A developer trying a new SDK',
      question: 'How do I send my first webhook to a local test endpoint?',
      check: 'The local endpoint receives the test event and the sender records a successful delivery.',
      format: 'Quickstart',
      outline: 'List prerequisites and the shortest sequence of commands to get a result. Show the expected output and how to recover from the first likely error.',
      test: 'Run every command in a clean environment. Repeat with one prerequisite missing. Record the error and verify that the recovery step works.',
      next: 'Link from the SDK landing page. End with the next real integration task.',
      metric: 'Of trial accounts that opened the quickstart on day one, count how many made a successful request within seven days. Report both counts.'
    },
    verify: {
      reader: 'An engineer checking an assistant’s migration advice',
      question: 'Does the current SDK still accept the old timeout option?',
      check: 'The answer names the tested SDK version and matches the behavior of both timeout settings.',
      format: 'AI answer and documentation audit',
      outline: 'Record the exact prompt with a dated answer. Match each claim to a public source, then put the supported answer beside the version limit on the source page.',
      test: 'Run the suggested example on the stated version. Compare it with the reference example. After editing the source, repeat the prompt in fresh sessions and save the citations.',
      next: 'Link the canonical answer from the relevant reference page and release notes.',
      metric: 'Correct answers citing the intended page / all recorded attempts. Log model, date and exact prompt. Keep incorrect answers and missing citations in the denominator.'
    }
  };
  const evidence = {
    run: 'Attach the inputs and outputs. Have a second engineer reproduce the result before publication.',
    docs: 'Label the claim as documented behavior. Link the exact version and section. Hold any performance claim until someone runs the test.',
    unknown: 'Hold publication. Ask the product owner for a test account and a known result. Record what would disprove the claim before running the test.'
  };
  const byId = id => document.getElementById(id);
  const form = byId('brief-builder');
  const goal = byId('goal');
  const reader = byId('reader');
  const question = byId('question');
  const check = byId('check');
  const fields = [reader, question, check];
  const proof = byId('evidence');
  const output = byId('brief-output');
  const status = byId('brief-status');
  const save = byId('save-brief');

  function showBrief(example) {
    const task = tasks[goal.value];
    const sections = [
      ['h3', question.value.trim()],
      ['p', 'Reader: ' + reader.value.trim()],
      ['h4', task.format], ['p', task.outline],
      ['h4', 'Pass condition to verify'], ['p', check.value.trim()],
      ['h4', 'Test to run'], ['p', task.test],
      ['h4', 'Publication check'], ['p', evidence[proof.value]],
      ['h4', 'Distribution'], ['p', task.next],
      ['h4', 'Measure'], ['p', task.metric]
    ];
    output.replaceChildren();
    sections.forEach(([tag, text]) => {
      const element = document.createElement(tag);
      element.textContent = text;
      output.appendChild(element);
    });
    status.textContent = example ? 'Example brief' : 'Your brief';
    save.hidden = false;
    if (!example) {
      status.focus();
      window.trackSiteEvent?.('brief_created', {brief_type: goal.value});
    }
  }

  function loadExample() {
    const task = tasks[goal.value];
    reader.value = task.reader;
    question.value = task.question;
    check.value = task.check;
    proof.value = 'run';
    fields.forEach(field => field.setCustomValidity(''));
    showBrief(true);
  }

  // Switch untouched examples together. Never overwrite a reader’s own question.
  const preset = location.hash.slice(1);
  if (Object.hasOwn(tasks, preset)) goal.value = preset;
  let previousGoal = goal.value;
  goal.addEventListener('change', () => {
    const previous = tasks[previousGoal];
    previousGoal = goal.value;
    for (const field of fields) {
      if (field.value === previous[field.id]) field.value = tasks[goal.value][field.id];
    }
    markEdited();
  });

  function markEdited() {
    save.hidden = true;
    status.textContent = 'Build the brief to apply your changes';
    output.replaceChildren();
    fields.forEach(field => field.setCustomValidity(''));
  }

  form.addEventListener('input', markEdited);
  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const field of fields) {
      if (!field.value.trim()) {
        field.setCustomValidity('Enter some text to include in the brief.');
        field.reportValidity();
        return;
      }
    }
    showBrief(false);
  });
  byId('example').addEventListener('click', loadExample);
  save.addEventListener('click', () => {
    const markdown = Array.from(output.children, element => {
      const prefix = {H3: '# ', H4: '## ', P: ''}[element.tagName];
      const text = element.textContent.replace(/\s+/g, ' ').replace(/[\\`*_{}[\]()<>#!|]/g, '\\$&');
      return prefix + text;
    }).join('\n\n');
    const file = new Blob([markdown + '\n'], {type: 'text/markdown;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'technical-content-brief.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    window.trackSiteEvent?.('brief_download', {brief_type: goal.value});
  });
  loadExample();
  form.hidden = false;
})();
