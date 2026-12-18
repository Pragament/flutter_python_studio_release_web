// Load the independent runtime only when selected. Failed loads can be retried.
(() => {
  let loading;
  let running = false;
  function script(src) {
    return new Promise((resolve, reject) => {
      const node = document.createElement('script');
      node.src = src;
      node.onload = resolve;
      node.onerror = () => { node.remove(); reject(new Error('Unable to load Skulpt. Check your connection and retry.')); };
      document.head.appendChild(node);
    });
  }
  async function load() {
    if (!loading) loading = (async () => {
      await script('https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js');
      await script('https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js');
    })().catch(error => { loading = null; throw error; });
    return loading;
  }
  window.skulptInterop = {
    async runCode(code, target, output) {
      if (running) return 'Skulpt is already running.';
      running = true;
      try {
        await load();
        const canvas = document.getElementById(target);
        if (!canvas) throw new Error('Turtle output is not attached. Try Run again.');
        canvas.replaceChildren();
        Sk.configure({
          output,
          read(path) {
            if (!Sk.builtinFiles.files[path]) throw new Error('Module not available in Skulpt: ' + path);
            return Sk.builtinFiles.files[path];
          },
          __future__: Sk.python3,
          inputfun: prompt => {
            const answer = window.prompt(prompt);
            return answer === null ? Promise.reject(new Error('Input cancelled')) : Promise.resolve(answer);
          },
          inputfunTakesPrompt: true,
          execLimit: 30000,
          yieldLimit: 50
        });
        Sk.TurtleGraphics = {target, width: Math.max(1, canvas.clientWidth), height: Math.max(1, canvas.clientHeight)};
        await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true));
        return null;
      } catch (error) {
        return String(error);
      } finally {
        running = false;
      }
    }
  };
})();
