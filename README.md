# Parcel Robot

<h1 align="center">
  <a href="https://musama2026.github.io/parcel-robot/">🎮 Play the game here</a>
</h1>

<p align="center">
  <a href="https://musama2026.github.io/parcel-robot/">
    <img src="home.png" alt="The home page with five topics, practice sessions, the final exam and the report" width="800">
  </a>
</p>

A 3D browser game that teaches Python to beginners. You complete the robot's code, predict what will happen, and then watch and hear it run line by line in a 3D depot.

![The robot sorts parcels while the code runs line by line](screenshot.png)

- **5 worlds with 26 levels:** Python basics, control flow, collections, functions and errors, files and modules
- **200 exam-style questions** that change every time: new ones come first, and weak areas come up more often
- **5 boss fights, practice sessions for all topics or only one, and a final exam** with 35 questions in 50 minutes, split by topic like the PCEP-30-03 syllabus
- **Reports:** after each session you see your weak areas, your last score and the level that helps
- **Practice lab:** after you finish a level, you can change all of its code and compare the result with what you expected
- **A picture of the memory:** every list, tuple, set and dictionary is a box, and its names are tags on the box
- **Sounds, 6 colour schemes, 96 stars and 5 robot upgrades**

## Play it on your computer

Open `index.html` in a browser. There is nothing to install, and it works without internet. If a browser cannot show 3D graphics, the game still works without the depot.

## Files

| File | What it does |
|---|---|
| `index.html` | The page |
| `style.css` | Colours, layout and movement |
| `levels.js` | All worlds and levels |
| `questions.js` | All 200 questions, sorted by topic and skill. The first answer is always the right one; the game mixes them |
| `sound.js` | All sounds, made by the browser. There are no sound files |
| `game.js` | Controls, stars, reports, bosses and the exam |
| `depot3d.js` | The 3D depot: the home page boxes, the robot, the belt, the vans, the office and the bosses |
| `lib/` | three.js, the library that draws the 3D graphics |
| `privacy.html` | Privacy and legal notice |
| `LICENSE.txt` | What you may and may not do with the game |
| `fonts/` | The three fonts of the game |
| `python.js` | A small Python interpreter for the game |

## What the robot understands

The game uses its own small Python interpreter, not the complete language. It knows the topics of the levels: numbers, text, f-strings, lists, tuples, sets, dictionaries, `if`, loops, functions, `try` / `except`, text files, `csv`, `math` and `random`. For other things, such as classes or list comprehensions, it says that they are not part of this game.

## Privacy

Stars, scores, code and answers are saved only in the player's browser. There are no accounts, no cookies and no tracking, and the page loads nothing from other websites. The host, GitHub Pages, records visitors' IP addresses for security. More in `privacy.html`.

## Found a mistake?

Please open an issue and say which level or question it is in. Ideas are welcome too.

## Terms of use

You may play the game, use it in class, share the link and read the code to learn. Please do not sell it or publish a changed version or a copy without permission. See `LICENSE.txt`.

## Notes

- This is a practice activity for learning Python. It is not connected to or approved by the Python Institute, OpenEDG or the Python Software Foundation. PCEP and Python are names that belong to their owners.
- All questions were written for this game from the public list of exam topics. They are not real exam questions.
- The game was built with the help of an AI assistant (Claude).
- The 3D graphics use three.js under the MIT License. See `lib/THREE-LICENSE.txt`.
- The fonts Lilita One, Nunito and JetBrains Mono are used under the SIL Open Font License. See `fonts/FONT-LICENSES.txt`.
