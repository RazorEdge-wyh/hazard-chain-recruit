const EMAIL = '2160634966@qq.com';
const DRAFT_KEY = 'nova-lab-application-draft';

const form = document.getElementById('applyForm');
const modal = document.getElementById('resultModal');
const resultText = document.getElementById('resultText');
const btnCopy = document.getElementById('btnCopy');
const btnMail = document.getElementById('btnMail');
const btnDownload = document.getElementById('btnDownload');
const modalClose = document.getElementById('modalClose');
const toastEl = document.getElementById('toast');

const fields = ['name', 'school', 'grade', 'mbti', 'contact', 'experience', 'awards']
  .map((id) => document.getElementById(id));

let lastSubmission = null;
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

function formatDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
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

/* ---------- 生成报名内容 ---------- */
function buildReport(data) {
  const lines = [
    '【大创项目组报名】',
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
    `提交时间：${formatDate(new Date())}`,
  ];
  return lines.join('\n');
}

function buildSubject(data) {
  return `【大创报名】${data.name} - ${data.school}`;
}

/* ---------- 弹窗 ---------- */
function openModal(report, subject) {
  resultText.textContent = report;
  btnMail.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(report)}`;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  modalClose.focus({ preventScroll: true });
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove('modal-open');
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

/* ---------- 事件绑定 ---------- */
fields.forEach((field) => {
  field.addEventListener('input', () => {
    if (field.closest('.field').classList.contains('has-error')) {
      setError(field, '');
    }
    if (field.tagName === 'TEXTAREA') updateCounters();
    saveDraft();
  });
  field.addEventListener('change', () => {
    if (field.closest('.field').classList.contains('has-error')) {
      setError(field, '');
    }
    saveDraft();
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = validate();
  if (!data) return;
  lastSubmission = { data, report: buildReport(data) };
  saveDraft();
  openModal(lastSubmission.report, buildSubject(data));
  showToast('已生成报名信息，请复制后发送邮件');
});

btnCopy.addEventListener('click', () => {
  if (lastSubmission) copyText(lastSubmission.report, '报名信息已复制');
});

btnDownload.addEventListener('click', () => {
  if (!lastSubmission) return;
  const blob = new Blob([lastSubmission.report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `大创报名-${lastSubmission.data.name || '报名表'}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast('已下载报名信息');
});

modalClose.addEventListener('click', closeModal);
modal.querySelector('[data-close]').addEventListener('click', closeModal);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.hidden) closeModal();
});

document.getElementById('copyEmail').addEventListener('click', () => {
  copyText(EMAIL, '邮箱地址已复制');
});

/* ---------- 动效 ---------- */
const revealTargets = document.querySelectorAll('.section-head, .card, .apply-form');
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
