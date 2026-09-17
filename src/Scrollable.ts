/*---------------------------------------------------------------------------------------------
 *  vugluscr — Core scroll state management
 *  Adapted from VS Code's base/common/scrollable.ts
 *--------------------------------------------------------------------------------------------*/

import { Emitter, Disposable } from "./lifecycle.js";

export interface ScrollEvent {
  inSmoothScrolling: boolean;

  oldWidth: number;
  oldScrollWidth: number;
  oldScrollLeft: number;

  width: number;
  scrollWidth: number;
  scrollLeft: number;

  oldHeight: number;
  oldScrollHeight: number;
  oldScrollTop: number;

  height: number;
  scrollHeight: number;
  scrollTop: number;

  widthChanged: boolean;
  scrollWidthChanged: boolean;
  scrollLeftChanged: boolean;

  heightChanged: boolean;
  scrollHeightChanged: boolean;
  scrollTopChanged: boolean;
}

export interface INewScrollDimensions {
  width?: number;
  scrollWidth?: number;
  height?: number;
  scrollHeight?: number;
}

export interface INewScrollPosition {
  scrollLeft?: number;
  scrollTop?: number;
}

export interface IScrollDimensions {
  readonly width: number;
  readonly scrollWidth: number;
  readonly height: number;
  readonly scrollHeight: number;
}

export interface IScrollPosition {
  readonly scrollLeft: number;
  readonly scrollTop: number;
}

export class ScrollState {
  public readonly rawScrollLeft: number;
  public readonly rawScrollTop: number;
  public readonly width: number;
  public readonly scrollWidth: number;
  public readonly scrollLeft: number;
  public readonly height: number;
  public readonly scrollHeight: number;
  public readonly scrollTop: number;

  constructor(
    width: number,
    scrollWidth: number,
    scrollLeft: number,
    height: number,
    scrollHeight: number,
    scrollTop: number,
  ) {
    width = width | 0;
    scrollWidth = scrollWidth | 0;
    scrollLeft = scrollLeft | 0;
    height = height | 0;
    scrollHeight = scrollHeight | 0;
    scrollTop = scrollTop | 0;

    this.rawScrollLeft = scrollLeft;
    this.rawScrollTop = scrollTop;

    if (width < 0) {
      width = 0;
    }
    if (scrollLeft + width > scrollWidth) {
      scrollLeft = scrollWidth - width;
    }
    if (scrollLeft < 0) {
      scrollLeft = 0;
    }

    if (height < 0) {
      height = 0;
    }
    if (scrollTop + height > scrollHeight) {
      scrollTop = scrollHeight - height;
    }
    if (scrollTop < 0) {
      scrollTop = 0;
    }

    this.width = width;
    this.scrollWidth = scrollWidth;
    this.scrollLeft = scrollLeft;
    this.height = height;
    this.scrollHeight = scrollHeight;
    this.scrollTop = scrollTop;
  }

  public equals(other: ScrollState): boolean {
    return (
      this.rawScrollLeft === other.rawScrollLeft &&
      this.rawScrollTop === other.rawScrollTop &&
      this.width === other.width &&
      this.scrollWidth === other.scrollWidth &&
      this.scrollLeft === other.scrollLeft &&
      this.height === other.height &&
      this.scrollHeight === other.scrollHeight &&
      this.scrollTop === other.scrollTop
    );
  }

  public withScrollDimensions(
    update: INewScrollDimensions,
    useRawScrollPositions: boolean,
  ): ScrollState {
    return new ScrollState(
      typeof update.width !== "undefined" ? update.width : this.width,
      typeof update.scrollWidth !== "undefined" ? update.scrollWidth : this.scrollWidth,
      useRawScrollPositions ? this.rawScrollLeft : this.scrollLeft,
      typeof update.height !== "undefined" ? update.height : this.height,
      typeof update.scrollHeight !== "undefined" ? update.scrollHeight : this.scrollHeight,
      useRawScrollPositions ? this.rawScrollTop : this.scrollTop,
    );
  }

  public withScrollPosition(update: INewScrollPosition): ScrollState {
    return new ScrollState(
      this.width,
      this.scrollWidth,
      typeof update.scrollLeft !== "undefined" ? update.scrollLeft : this.rawScrollLeft,
      this.height,
      this.scrollHeight,
      typeof update.scrollTop !== "undefined" ? update.scrollTop : this.rawScrollTop,
    );
  }

  public createScrollEvent(previous: ScrollState): ScrollEvent {
    return {
      inSmoothScrolling: false,
      oldWidth: previous.width,
      oldScrollWidth: previous.scrollWidth,
      oldScrollLeft: previous.scrollLeft,
      width: this.width,
      scrollWidth: this.scrollWidth,
      scrollLeft: this.scrollLeft,
      oldHeight: previous.height,
      oldScrollHeight: previous.scrollHeight,
      oldScrollTop: previous.scrollTop,
      height: this.height,
      scrollHeight: this.scrollHeight,
      scrollTop: this.scrollTop,
      widthChanged: this.width !== previous.width,
      scrollWidthChanged: this.scrollWidth !== previous.scrollWidth,
      scrollLeftChanged: this.scrollLeft !== previous.scrollLeft,
      heightChanged: this.height !== previous.height,
      scrollHeightChanged: this.scrollHeight !== previous.scrollHeight,
      scrollTopChanged: this.scrollTop !== previous.scrollTop,
    };
  }
}

export class Scrollable extends Disposable {
  private state: ScrollState;

  private readonly onScrollEmitter = this.register(new Emitter<ScrollEvent>());
  public readonly onScroll = this.onScrollEmitter.event;

  constructor() {
    super();
    this.state = new ScrollState(0, 0, 0, 0, 0, 0);
  }

  public getScrollDimensions(): IScrollDimensions {
    return this.state;
  }

  public setScrollDimensions(
    dimensions: INewScrollDimensions,
    useRawScrollPositions: boolean,
  ): void {
    const newState = this.state.withScrollDimensions(dimensions, useRawScrollPositions);
    this.setState(newState);
  }

  public getCurrentScrollPosition(): IScrollPosition {
    return this.state;
  }

  public setScrollPositionNow(update: INewScrollPosition): void {
    const newState = this.state.withScrollPosition(update);
    this.setState(newState);
  }

  private setState(newState: ScrollState): void {
    const oldState = this.state;
    if (oldState.equals(newState)) {
      return;
    }
    this.state = newState;
    this.onScrollEmitter.fire(this.state.createScrollEvent(oldState));
  }
}
