interface IrcRoute {
    channel: string;
    day: string;
    month: string;
    path: string;
}
interface IrcRecord extends IrcRoute {
    html: string;
    calendar: string;
    title: string;
    savedAt: number;
}
type IrcNoise = 'bots' | 'topics' | 'nicks' | 'events' | 'joins';
type IrcFilters = Record<IrcNoise, boolean> & { botNicks: string; live: boolean };
interface IrcEntry {
    id: string;
    nick: string;
    kind: IrcNoise | 'human';
    text: string;
}
interface IrcRow extends IrcEntry {
    node: HTMLElement;
}
interface IrcJob {
    scope: string;
    controller: AbortController;
    promise: Promise<unknown> | null;
}
