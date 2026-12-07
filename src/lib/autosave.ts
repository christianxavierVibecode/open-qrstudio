import Dexie, { type Table } from 'dexie';
import type { ErrorCorrectionLevel, FinderColor, FinderShape, LogoShape, QrStyle } from './qr';

export interface SavedQrState {
	id: string;
	url: string;
	style: QrStyle;
	finderShape: FinderShape;
	fg: string;
	bg: string;
	transparent: boolean;
	sync: boolean;
	finders: [FinderColor, FinderColor, FinderColor];
	logoOn: boolean;
	logoSrc: string;
	logoName: string;
	logoSize: number;
	logoShape: LogoShape;
	plate: boolean;
	autoColorFromLogo: boolean;
	margin: number;
	ecl: ErrorCorrectionLevel;
	exportSize: number;
	updatedAt: number;
}

class AutosaveDatabase extends Dexie {
	qrState!: Table<SavedQrState, string>;

	constructor() {
		super('open-qrstudio-autosave');
		this.version(1).stores({
			qrState: 'id, updatedAt'
		});
	}
}

const autosaveDb = new AutosaveDatabase();
const STATE_ID = 'current';

export async function saveQrState(state: Omit<SavedQrState, 'id' | 'updatedAt'>): Promise<void> {
	await autosaveDb.qrState.put({
		...state,
		id: STATE_ID,
		updatedAt: Date.now()
	});
}

export async function loadQrState(): Promise<SavedQrState | undefined> {
	return autosaveDb.qrState.get(STATE_ID);
}

export async function clearQrState(): Promise<void> {
	await autosaveDb.qrState.delete(STATE_ID);
}
