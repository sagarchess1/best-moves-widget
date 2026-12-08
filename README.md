# Best moves widget

A stream overlay that shows the engine's top three moves for a live chess game, each with its evaluation. Made for OBS as a Browser source with a transparent background.

## Use

1. Open `index.html` (the setup page) and paste a Lichess broadcast link: a tournament, a round, or one board.
2. Copy the address it gives you.
3. In OBS: Sources, +, Browser. Paste the address and set the size shown on the setup page (card 440 x 320, strip 1200 x 115).

Nothing else has to run. A tournament link follows the round being played and moves to the next round by itself.

## What it shows

- Each row is the evaluation and the move with its number: `24. Nf3` when White is to play, `24...Nf6` when Black is.
- Evaluations are from White's side: a white pill means White is better, a black pill means Black is better.
- When the best move is the only good one, the heading changes to "Only move" and the row turns blue.
- Move count slide (optional): of all the legal moves in the position, how many leave the side to move better, how many are equal, and how many leave the opponent better. Up to 0.30 either way counts as equal; beyond that a side is better. It can be shown by itself or in turn with the best moves.

## Where the evaluation comes from

The widget reads the moves from the Lichess broadcast API. For each position it asks Lichess for its stored evaluation; when Lichess has fewer than three lines, or lines shallower than depth 18, a small Stockfish that runs inside the page fills in, looks to depth 18 and stops. The move count comes from a second small Stockfish in the page that rates every legal move. To stay light on the streaming computer it looks to depth 12, which takes a few seconds on one processor core after each move, and then rests until the next move.

## Address options

`widget.html?src=<Lichess broadcast link>` plus, if wanted: `layout=strip`, `lines=1` to `3`, `board=2` (second board of the round), `engine=0` (Lichess only), `lichess=0` (own engine only), `accent=c80d28` (colour of the small bar), `slide=count` (the move count only) or `slide=both` (best moves and the move count in turn), `edge=0.5` (where "equal" ends and "better" begins, in pawns; 0.3 if left out), `depth=14` (how deep the move count looks; 12 if left out), `bestdepth=22` (how deep the page's engine looks for the best moves; 18 if left out), `sesse=1` (take the move count from the live analysis at analysis.sesse.net while it follows the same game, with the widget's own engine filling in otherwise; that feed cannot be read by a browser page on another site, so on this hosted copy the option changes nothing).

## Credits and licences

- Engine: [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19.0.1, lite single-threaded build, by Nathan Rugg, built from [Stockfish](https://github.com/official-stockfish/Stockfish). Licensed under GPL-3.0; the licence text is in `sf/COPYING.txt` and the source is at https://github.com/nmrugg/stockfish.js/tree/v19.0.1. The files in `sf/` are unmodified.
- Font: Montserrat, SIL Open Font License 1.1 (`fonts/OFL.txt`).
- Game data and stored evaluations: [Lichess](https://lichess.org/api).
