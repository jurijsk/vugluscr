/**
 * Teardown is structural, not nominal: anything carrying a `dispose` method can
 * be handed to a store and it gets called. Nothing has to implement — or even
 * know about — a shared interface.
 */
type Disposes = {
    dispose(): void;
};
export declare class DisposableStore {
    private readonly disposables;
    private isDisposed;
    add<T extends Disposes>(disposable: T): T;
    dispose(): void;
}
export type Listener<T> = (e: T) => void;
/**
 * A subscription function: hand it a listener, get back something you can
 * `dispose()` to unsubscribe. Named so consumers re-exporting an emitter's
 * `event` can write the type down.
 */
export type Event<T> = (listener: Listener<T>) => {
    dispose(): void;
};
export declare class Emitter<T> {
    private listeners;
    private disposed;
    get event(): Event<T>;
    fire(event: T): void;
    dispose(): void;
}
export declare class Disposable {
    private readonly store;
    protected register<T extends Disposes>(disposable: T): T;
    dispose(): void;
}
export {};
