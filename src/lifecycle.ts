/*---------------------------------------------------------------------------------------------
 *  vugluscr — event emitter utilities
 *  Adapted from VS Code's base/common/event.ts
 *--------------------------------------------------------------------------------------------*/

/**
 * Teardown is structural, not nominal: anything carrying a `dispose` method can
 * be handed to a store and it gets called. Nothing has to implement — or even
 * know about — a shared interface.
 */
type Disposes = { dispose(): void };

export class DisposableStore {
  private readonly disposables: Disposes[] = [];
  private isDisposed = false;

  public add<T extends Disposes>(disposable: T): T {
    if (this.isDisposed) {
      disposable.dispose();
      return disposable;
    }
    this.disposables.push(disposable);
    return disposable;
  }

  public dispose(): void {
    if (this.isDisposed) {
      return;
    }
    this.isDisposed = true;
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
  }
}

export type Listener<T> = (e: T) => void;

/**
 * A subscription function: hand it a listener, get back something you can
 * `dispose()` to unsubscribe. Named so consumers re-exporting an emitter's
 * `event` can write the type down.
 */
export type Event<T> = (listener: Listener<T>) => { dispose(): void };

export class Emitter<T> {
  private listeners: Listener<T>[] = [];
  private disposed = false;

  public get event(): Event<T> {
    return (listener: Listener<T>) => {
      if (this.disposed) {
        return { dispose: () => {} };
      }
      this.listeners.push(listener);
      return {
        dispose: () => {
          const listenerIndex = this.listeners.indexOf(listener);
          if (listenerIndex >= 0) {
            this.listeners.splice(listenerIndex, 1);
          }
        },
      };
    };
  }

  public fire(event: T): void {
    if (this.disposed) {
      return;
    }
    const snapshot = this.listeners.slice();
    for (const listener of snapshot) {
      listener(event);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.listeners.length = 0;
  }
}

export class Disposable {
  private readonly store = new DisposableStore();

  protected register<T extends Disposes>(disposable: T): T {
    return this.store.add(disposable);
  }

  public dispose(): void {
    this.store.dispose();
  }
}
