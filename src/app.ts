import './styles/main.scss';
import { MermaidRenderer } from './renderers/mermaidRenderer';
import { GraphvizRenderer } from './renderers/graphvizRenderer';

type Tab = 'mermaid' | 'graphviz';

type RendererMap = {
  mermaid: MermaidRenderer;
  graphviz: GraphvizRenderer;
};

class DiagramApp {
  private renderers: RendererMap;
  private debounceTimers: Partial<Record<Tab, number>> = {};

  constructor() {
    this.renderers = {
      mermaid: new MermaidRenderer(),
      graphviz: new GraphvizRenderer()
    };

    this.mount();
  }

  private mount() {
    const root = document.getElementById('app');
    if (!root) {
      throw new Error('#app element not found');
    }

    root.innerHTML = this.template();
    this.bindEvents();
  }

  private template(): string {
    return `
      <header class="page-header">
        <h1>Henkan Lite</h1>
        <p>Mermaid / Graphviz DOT をブラウザだけでプレビュー & エクスポート</p>
      </header>
      <main>
        <nav class="tabs">
          <button class="tab-button active" data-tab="mermaid">Mermaid</button>
          <button class="tab-button" data-tab="graphviz">Graphviz DOT</button>
        </nav>
        ${['mermaid', 'graphviz'].map(tab => this.editorMarkup(tab as Tab)).join('')}
      </main>
    `;
  }

  private editorMarkup(tab: Tab): string {
    const label = tab === 'mermaid' ? 'Mermaid' : 'Graphviz DOT';
    const isActive = tab === 'mermaid';
    return `
      <section class="tab ${isActive ? 'active' : ''}" id="${tab}">
        <div class="editor">
          <section class="editor__panel">
            <textarea id="${tab}-input" placeholder="${label} コードを入力..."></textarea>
            <div class="button-row">
              <button id="${tab}-clear" type="button">クリア</button>
              <button id="${tab}-export" type="button">PNG 書き出し</button>
              <button id="${tab}-export-svg" type="button">SVG 書き出し</button>
            </div>
          </section>
          <section class="editor__panel">
            <header class="preview-header">
              <h2>プレビュー</h2>
              <p id="${tab}-error" class="error" role="status"></p>
            </header>
            <div id="${tab}-output" class="preview" aria-live="polite"></div>
          </section>
        </div>
      </section>
    `;
  }

  private bindEvents() {
    document.querySelectorAll<HTMLButtonElement>('.tab-button').forEach(button => {
      button.addEventListener('click', () => {
        const tab = button.dataset.tab as Tab | undefined;
        if (!tab) return;
        this.switchTab(tab);
      });
    });

    (['mermaid', 'graphviz'] as const).forEach(tab => {
      const input = document.getElementById(`${tab}-input`) as HTMLTextAreaElement | null;
      const output = document.getElementById(`${tab}-output`);
      const error = document.getElementById(`${tab}-error`);

      if (!input || !output || !error) return;

      input.addEventListener('input', () => {
        this.debounceRender(tab, input.value, output, error);
      });

      document.getElementById(`${tab}-clear`)?.addEventListener('click', () => {
        input.value = '';
        output.innerHTML = '';
        error.textContent = '';
      });

      document.getElementById(`${tab}-export`)?.addEventListener('click', async () => {
        await this.exportDiagram(tab, 'png');
      });

      document.getElementById(`${tab}-export-svg`)?.addEventListener('click', async () => {
        await this.exportDiagram(tab, 'svg');
      });
    });
  }

  private switchTab(tab: Tab) {
    document.querySelectorAll('.tab-button').forEach(button => {
      button.classList.toggle('active', button instanceof HTMLButtonElement && button.dataset.tab === tab);
    });

    document.querySelectorAll('.tab').forEach(section => {
      section.classList.toggle('active', section instanceof HTMLElement && section.id === tab);
    });
  }

  private debounceRender(tab: Tab, code: string, output: HTMLElement, error: HTMLElement) {
    const timer = this.debounceTimers[tab];
    if (typeof timer === 'number') {
      window.clearTimeout(timer);
    }

    this.debounceTimers[tab] = window.setTimeout(() => {
      this.renderers[tab].render(code, output, error);
    }, 400);
  }

  private async exportDiagram(tab: Tab, format: 'png' | 'svg') {
    const textarea = document.getElementById(`${tab}-input`) as HTMLTextAreaElement | null;
    if (!textarea) return;

    const code = textarea.value.trim();
    if (!code) {
      window.alert('コードを入力してください。');
      return;
    }

    try {
      const renderer = this.renderers[tab];
      const blob = format === 'png' ? await renderer.exportAsPNG(code) : await renderer.exportAsSVG(code);
      this.downloadBlob(blob, `${tab}-diagram.${format}`);
    } catch (err) {
      console.error(err);
      window.alert('書き出しに失敗しました。コードを確認してください。');
    }
  }

  private downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}

new DiagramApp();
