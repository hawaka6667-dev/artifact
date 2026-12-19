/**
 * SymStudio Markdown Scratchpad Module
 * Zero-ceremony distraction-free notepad directly bound to NOTES.md.
 */

import { t } from './i18n.js';

const btnOpenNotes = document.getElementById('btnOpenNotes');
const btnCloseNotes = document.getElementById('btnCloseNotes');
const notesModal = document.getElementById('notesModal');
const notesEditor = document.getElementById('notesEditor');
const notesSaveStatus = document.getElementById('notesSaveStatus');
const btnCopyNotes = document.getElementById('btnCopyNotes');

let saveTimeout = null;

export function initNotes() {
  if (btnOpenNotes) {
    btnOpenNotes.addEventListener('click', () => {
      if (!notesModal) return;
      notesModal.classList.toggle('open');
      if (notesModal.classList.contains('open')) {
        loadNotes();
        if (notesEditor) notesEditor.focus();
      }
    });
  }

  if (btnCloseNotes) {
    btnCloseNotes.addEventListener('click', () => {
      if (notesModal) notesModal.classList.remove('open');
    });
  }

  document.addEventListener('click', (e) => {
    if (notesModal && notesModal.classList.contains('open') && !notesModal.contains(e.target) && e.target !== btnOpenNotes && !btnOpenNotes.contains(e.target)) {
      notesModal.classList.remove('open');
    }
  });

  if (notesEditor) {
    notesEditor.addEventListener('input', () => {
      if (notesSaveStatus) {
        notesSaveStatus.innerText = t('notesSaving') || '正在自动保存...';
        notesSaveStatus.style.color = '#f59e0b';
      }
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(saveNotes, 500);
    });

    // Support Tab key for indentation
    notesEditor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = notesEditor.selectionStart;
        const end = notesEditor.selectionEnd;
        notesEditor.value = notesEditor.value.substring(0, start) + '  ' + notesEditor.value.substring(end);
        notesEditor.selectionStart = notesEditor.selectionEnd = start + 2;
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(saveNotes, 500);
      }
    });
  }

  if (btnCopyNotes) {
    btnCopyNotes.addEventListener('click', () => {
      if (!notesEditor) return;
      const text = notesEditor.value.trim();
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        const origText = btnCopyNotes.innerText;
        btnCopyNotes.innerText = '✓ ' + (t('notesCopied') || '已复制');
        setTimeout(() => { btnCopyNotes.innerText = origText; }, 2000);
      });
    });
  }

  loadNotes();
}

const NOTES_STORAGE_KEY = 'mathlab_notes_v1';

export async function loadNotes() {
  try {
    const saved = localStorage.getItem(NOTES_STORAGE_KEY) || '';
    if (notesEditor && document.activeElement !== notesEditor) {
      notesEditor.value = saved;
    }
    if (notesSaveStatus) {
      notesSaveStatus.innerText = 'Browser LocalStorage';
      notesSaveStatus.style.color = '#10b981';
    }
  } catch (e) {
    console.warn('Failed loading notes from localStorage:', e);
  }
}

export async function saveNotes() {
  if (!notesEditor) return;
  const content = notesEditor.value;
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, content);
    if (notesSaveStatus) {
      notesSaveStatus.innerText = 'Saved locally';
      notesSaveStatus.style.color = '#10b981';
    }
  } catch (e) {
    if (notesSaveStatus) {
      notesSaveStatus.innerText = 'Storage quota exceeded';
      notesSaveStatus.style.color = '#ef4444';
    }
  }
}

export function renderNotesUI() {
  if (notesSaveStatus) {
    notesSaveStatus.innerText = 'Browser LocalStorage';
  }
}
