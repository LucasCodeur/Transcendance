type ImportGedErrorsConstructor = {
	file?: string | undefined;
	newTreeName?: string | undefined;
	orgaName?: string | undefined;
}

export class ImportGedErrors {
	file: string | undefined;
	newTreeName: string | undefined;
	orgaName: string | undefined; 

	constructor(data: ImportGedErrorsConstructor) {
		this.file = data.file;
		this.newTreeName = data.newTreeName;
		this.orgaName = data.orgaName;
	}
};
