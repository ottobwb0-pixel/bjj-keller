/** Startpositionen fürs Freie Rollen und den Escape-Drill */
export interface Start { id: string; name: string; role: 'Stand' | 'Oben' | 'Unten'; escape?: string }

export const starts: Start[] = [
  { id: 'stand.neutral', name: 'Stand', role: 'Stand' },
  { id: 'cgt.inside', name: 'Closed Guard', role: 'Oben' },
  { id: 'og.legs', name: 'Open Guard', role: 'Oben' },
  { id: 'ht.shield', name: 'Half Guard', role: 'Oben' },
  { id: 'st.base', name: 'Side Control', role: 'Oben' },
  { id: 'mt.low', name: 'Mount', role: 'Oben' },
  { id: 'bt.belt', name: 'Rücken', role: 'Oben' },
  { id: 'tt.base', name: 'Turtle', role: 'Oben' },
  { id: 'cgb.upright', name: 'Closed Guard', role: 'Unten' },
  { id: 'cgb.standing', name: 'Open Guard', role: 'Unten' },
  { id: 'bf.base', name: 'Butterfly Guard', role: 'Unten' },
  { id: 'hb.flat', name: 'Half Guard', role: 'Unten' },
  { id: 'mb.flat', name: 'Mount', role: 'Unten', escape: 'Er sitzt auf dir' },
  { id: 'sb.flat', name: 'Side Control', role: 'Unten', escape: 'Er liegt quer auf dir' },
  { id: 'bb.held', name: 'Rücken', role: 'Unten', escape: 'Er hat Hooks und Seatbelt' },
  { id: 'tb.base', name: 'Turtle', role: 'Unten', escape: 'Du bist auf den Knien' },
  { id: 'ab.held', name: 'Ashi Garami', role: 'Unten', escape: 'Er hat dein Bein' },
]
