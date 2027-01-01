const HEADING = /^(chapter|part|book|canto|act|scene|letter|stave|volume|section|prologue|epilogue|introduction|preface|foreword|afterword|अध्याय|भाग)(\s+[\divxlc]+|\s+(the\s+)?\w+)?\b[.:—–-]?.{0,60}$/i;

/** "Chapter Two" and its relatives. */
export const isHeading = (line: string) => line.length < 80 && HEADING.test(line) && !/[,;]$/.test(line) && !/[a-z]\.$/.test(line.slice(12));
/** A name has no full stop after it, and its longer words start with a capital letter. */
export const looksNamed = (l: string) => l.length < 70 && !/[.,;:!?…—”"’']$/.test(l) && l.split(/\s+/).every((w) => w.length < 4 || !/^\p{Ll}/u.test(w));
