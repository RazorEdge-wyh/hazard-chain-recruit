const EMAIL = '2160634966@qq.com';
const PROJECT = '基于多模态视觉语言模型与无人机的高海拔灾害链识别推演与预警方法研究';
const DRAFT_KEY = 'nova-lab-dark-draft';

const form = document.getElementById('applyForm');
const hint = document.getElementById('formHint');
const btnCopy = document.getElementById('btnCopy');
const toastEl = document.getElementById('toast');

const fields = ['name', 'school', 'grade', 'mbti', 'contact', 'experience', 'awards']
  .map((id) => document.getElementById(id));

let toastTimer = null;

/* ---------- 工具 ---------- */
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function setError(field, message) {
  const wrapper = field.closest('.field');
  const slot = form.querySelector(`[data-error-for="${field.id}"]`);
  if (wrapper) wrapper.classList.toggle('has-error', Boolean(message));
  if (slot) slot.textContent = message || '';
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
}

function clearErrors() {
  fields.forEach((field) => setError(field, ''));
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function collectData() {
  return {
    name: fields[0].value.trim(),
    school: fields[1].value.trim(),
    grade: fields[2].value,
    mbti: fields[3].value,
    contact: fields[4].value.trim(),
    experience: fields[5].value.trim(),
    awards: fields[6].value.trim(),
  };
}

/* ---------- 校验 ---------- */
function validate() {
  clearErrors();
  const data = collectData();
  const rules = [
    { field: fields[0], valid: data.name.length > 0, message: '请填写姓名' },
    { field: fields[1], valid: data.school.length > 0, message: '请填写学院和专业' },
    { field: fields[2], valid: data.grade.length > 0, message: '请选择年级' },
    {
      field: fields[4],
      valid: data.contact.length > 0,
      message: '请填写联系方式（手机号、微信号或邮箱）',
    },
    {
      field: fields[5],
      valid: data.experience.length >= 5,
      message: data.experience.length === 0 ? '请填写项目经历' : '再多写几个字吧（至少 5 个字）',
    },
  ];

  let firstInvalid = null;
  rules.forEach((rule) => {
    if (!rule.valid) {
      setError(rule.field, rule.message);
      if (!firstInvalid) firstInvalid = rule.field;
    }
  });

  if (firstInvalid) {
    firstInvalid.focus({ preventScroll: true });
    firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return null;
  }
  return data;
}

/* ---------- 生成内容 ---------- */
function buildReport(data) {
  const now = new Date();
  const time = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return [
    '【大创项目报名】',
    `项目：${PROJECT}`,
    '',
    `姓名：${data.name}`,
    `学院 / 专业：${data.school}`,
    `年级：${data.grade}`,
    `MBTI：${data.mbti || '未填写'}`,
    `联系方式：${data.contact}`,
    '',
    '项目经历：',
    data.experience,
    '',
    '获奖情况：',
    data.awards || '无',
    '',
    `提交时间：${time}`,
  ].join('\n');
}

function buildMailto(data, report) {
  const subject = `【大创报名】${data.name} - ${data.school}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(report)}`;
}

/* ---------- 复制 ---------- */
async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    showToast(successMessage || '已复制到剪贴板');
    return true;
  } catch (error) {
    showToast('复制失败，请手动选中文本复制');
    return false;
  }
}

/* ---------- 草稿 ---------- */
function saveDraft() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(collectData()));
  } catch (error) {
    /* 隐私模式下忽略 */
  }
}

function restoreDraft() {
  let draft = null;
  try {
    draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
  } catch (error) {
    return;
  }
  if (!draft) return;
  fields.forEach((field) => {
    if (typeof draft[field.id] === 'string') {
      field.value = draft[field.id];
    }
  });
  updateCounters();
}

/* ---------- 字数统计 ---------- */
function updateCounters() {
  form.querySelectorAll('[data-counter-for]').forEach((counter) => {
    const field = document.getElementById(counter.dataset.counterFor);
    if (!field) return;
    counter.textContent = `${field.value.length} / ${field.maxLength}`;
  });
}

/* ---------- 事件 ---------- */
fields.forEach((field) => {
  field.addEventListener('input', () => {
    if (field.closest('.field').classList.contains('has-error')) setError(field, '');
    if (field.tagName === 'TEXTAREA') updateCounters();
    saveDraft();
  });
  field.addEventListener('change', () => {
    if (field.closest('.field').classList.contains('has-error')) setError(field, '');
    saveDraft();
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = validate();
  if (!data) return;

  const report = buildReport(data);
  saveDraft();

  window.location.href = buildMailto(data, report);
  showToast('已打开邮箱，请确认并发送');
  hint.textContent = '已为你打开邮件窗口。若没有反应，请点击「复制报名信息」，手动发送到 2160634966@qq.com。';
});

btnCopy.addEventListener('click', () => {
  const data = collectData();
  copyText(buildReport(data), '报名信息已复制，请粘贴到邮件正文');
});

document.getElementById('copyEmail').addEventListener('click', () => {
  copyText(EMAIL, '邮箱地址已复制');
});

/* ---------- 动效 ---------- */
const revealTargets = document.querySelectorAll(
  '.section-head, .split-aside, .split-body > *, .research-item, .roles li, .apply-form'
);
revealTargets.forEach((el) => el.classList.add('reveal'));

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealTargets.forEach((el) => observer.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('in'));
}

restoreDraft();
