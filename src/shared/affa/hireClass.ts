/** Which machine type an enquiry is asking for, read from its text. Falls back to an excavator. */
const WORDS: [RegExp, string][] = [[/tar/i, 'Tar machine'], [/crane/i, 'Mobile crane'], [/backhoe|jcb/i, 'Backhoe loader'], [/roller/i, 'Road roller'], [/fork/i, 'Forklift'], [/excavator/i, 'Excavator']]
export const machineOf = (need: string) => WORDS.find(([r]) => r.test(need))?.[1] ?? 'Excavator'
