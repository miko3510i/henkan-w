import mermaid from 'mermaid';

export class MermaidRenderer {
  private initialized = false;

  constructor() {
    void this.init();
  }

  private async init() {
    if (this.initialized) return;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'default',
      flowchart: {
        useMaxWidth: true,
        htmlLabels: true
      }
    });
    this.initialized = true;
  }

  async render(code: string, output: HTMLElement, error: HTMLElement) {
    await this.init();

    if (!code.trim()) {
      output.innerHTML = '';
      error.textContent = '';
      return;
    }

    try {
      await mermaid.parse(code);
      const { svg } = await mermaid.render(`mermaid-${Date.now()}`, code);
      output.innerHTML = svg;
      error.textContent = '';
    } catch (err) {
      console.error('Mermaid render error', err);
      output.innerHTML = '';
      error.textContent = this.friendlyMessage(err);
    }
  }

  async exportAsPNG(code: string): Promise<Blob> {
    await this.init();
    if (!code.trim()) {
      throw new Error('Mermaid コードが空です');
    }

    const { svg } = await mermaid.render(`mermaid-${Date.now()}`, code);
    return this.svgToPNG(svg);
  }

  async exportAsSVG(code: string): Promise<Blob> {
    await this.init();
    if (!code.trim()) {
      throw new Error('Mermaid コードが空です');
    }

    const { svg } = await mermaid.render(`mermaid-${Date.now()}`, code);
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  private svgToPNG(svg: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const svgBlob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(svgBlob);

      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;

        const context = canvas.getContext('2d');
        if (!context) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas が利用できません'));
          return;
        }

        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0);

        canvas.toBlob(blob => {
          URL.revokeObjectURL(url);
          if (!blob) {
            reject(new Error('PNG 生成に失敗しました'));
            return;
          }
          resolve(blob);
        }, 'image/png');
      };

      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('SVG を読み込めませんでした'));
      };

      image.src = url;
    });
  }

  private friendlyMessage(err: unknown): string {
    if (err instanceof Error) {
      return `構文エラー: ${err.message}`;
    }
    return '構文エラーが発生しました。';
  }
}
