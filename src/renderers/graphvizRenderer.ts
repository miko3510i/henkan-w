import { Graphviz } from '@hpcc-js/wasm';

export class GraphvizRenderer {
  private modulePromise: Promise<GraphvizInstance> | null = null;

  private getModule(): Promise<GraphvizInstance> {
    if (!this.modulePromise) {
      this.modulePromise = Graphviz.load();
    }
    return this.modulePromise;
  }

  async render(code: string, output: HTMLElement, error: HTMLElement) {
    if (!code.trim()) {
      output.innerHTML = '';
      error.textContent = '';
      return;
    }

    try {
      const graphviz = await this.getModule();
      const svg = graphviz.dot(code);
      output.innerHTML = svg;
      error.textContent = '';
    } catch (err) {
      console.error('Graphviz render error', err);
      output.innerHTML = '';
      error.textContent = this.friendlyMessage(err);
    }
  }

  async exportAsPNG(code: string): Promise<Blob> {
    if (!code.trim()) {
      throw new Error('Graphviz コードが空です');
    }

    const graphviz = await this.getModule();
    const svg = graphviz.dot(code);
    return this.svgToPNG(svg);
  }

  async exportAsSVG(code: string): Promise<Blob> {
    if (!code.trim()) {
      throw new Error('Graphviz コードが空です');
    }

    const graphviz = await this.getModule();
    const svg = graphviz.dot(code);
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

type GraphvizInstance = Awaited<ReturnType<typeof Graphviz.load>>;
