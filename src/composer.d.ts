// X uses Draft.js for posts. Only touch the editor that owns the selected DOM node.
interface DraftSelection {
    merge(range: {
        anchorKey: string;
        anchorOffset: number;
        focusKey: string;
        focusOffset: number;
        hasFocus: boolean;
        isBackward: boolean;
    }): DraftSelection;
    equals(other: DraftSelection): boolean;
}
interface DraftState {
    constructor: {forceSelection(state: DraftState, selection: DraftSelection): DraftState};
    getSelection(): DraftSelection;
    getCurrentContent(): {
        getPlainText(): string;
        getFirstBlock(): {getKey(): string};
        getLastBlock(): {getKey(): string; getLength(): number};
    };
}
interface DraftEditor {
    editor: Element;
    update(state: DraftState): void;
    props?: {editorState: DraftState};
    _latestEditorState: DraftState;
}
interface DraftFiber {
    stateNode?: Partial<DraftEditor>;
    return?: DraftFiber;
}
interface PostControl {
    row: HTMLElement;
    avatar: Element | null;
}
