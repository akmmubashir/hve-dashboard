// The assistant. In this prototype it understands questions by rule against the sample records; no AI model is connected.
// It reads only what the role may open, and never saves anything without a confirmation.
// Brain: assistantBrain.ts · Look and voice: assistantUi.tsx · Dates and free machines: assistantKit.ts
export { parseDates, freeMachines, fmtDay } from './assistantKit'
export { AssistantButton } from './assistantUi'
