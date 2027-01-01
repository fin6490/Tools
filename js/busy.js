// busy.js — when to say how many people are playing. A small head count ("#19 of
// 32 divers") makes the site look empty, so counts only show once there's a crowd,
// and come back on their own when there is. Percentages and places always show.
// Friend leagues, classes and rooms don't use this: there you know who's in.

// The quiet spell after Christmas 2026. While it's true the "Your result is in" box
// stays away, along with the lines that point to it and "You were the 2nd to play
// today". Set it to false to bring them back.
export const QUIET = true;

const CROWD = 100;
export const crowded = (n) => (n | 0) >= CROWD;
// A count worth showing, with the words around it: ofCrowd(212, (n) => ` of ${n}`).
export const ifCrowd = (n, words, quiet = "") => (crowded(n) ? words((n | 0).toLocaleString("en-GB")) : quiet);
