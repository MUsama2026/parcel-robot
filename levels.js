/* All worlds and levels. The questions are in questions.js.
   To add a level, copy one block and change it. "____" is a gap the player fills.

   belts   the parcels on the belt. Leave it out if the robot makes the parcels itself
   files   text files that exist before the program starts
   inputs  what the customer types when the program calls input()
   goal    what must be in the van, what must be printed, and what the files must hold
   ask     the prediction question. "count" works out the true answer after the run
   options the answers for the prediction. Without it, the buttons are 0 to 5
   wrong   optional extra help for common mistakes, tips: extra help for error types */
const WORLDS = [
  { id: 'basics', name: 'Python basics', boss: { id: 'boss1', name: 'Mix-Up', color: '#3c5a9a', dark: '#2a4076', text: 'Mix-Up swaps numbers and words. Read every type carefully!' }, levels: [
    {
      id: 'print', name: 'First words', idea: 'print', screen: true,
      mission: 'Teach the robot to say hello with its own name, and then to beep three times.',
      code: `robot = "Pip"

print("Hello,", ____)
print(____ * 3)`,
      gaps: [['"robot"', 'Robot', 'robot'], ['"beep"', 'beep', '"beep" + 1']],
      solution: ['robot', '"beep"'],
      goal: { prints: ['Hello, Pip', 'beepbeepbeep'] },
      ask: 'What will be on the first line of the screen?',
      options: ['Hello, Pip', 'Hello, robot', 'Hello, "Pip"'], count: r => r.prints[0],
      wrong: r => r.prints[0] === 'Hello, robot' ? 'With quote marks, "robot" is only a word. Without them, it is the name of the box that holds "Pip".' : '',
      hints: ['Quote marks make text. Names without quote marks point to a value.', 'Python sees a difference between Robot and robot.'],
      learned: 'Text goes in quote marks, variable names do not. "beep" * 3 repeats the text, and print() puts a space between its values.',
      tryNext: 'Add sep="-" inside the first print(), after robot. What happens to the space?'
    },
    {
      id: 'input', name: 'A customer calls', idea: 'input', screen: true, inputs: ['3'],
      mission: 'The customer types a number of boxes. Add 2 extra boxes and show the new number.',
      code: `boxes = input("How many boxes? ")
boxes = ____(boxes)
extra = 2

print("Load", boxes ____ extra, "boxes")`,
      gaps: [['str', 'int', 'bool'], ['*', '-', '+']],
      solution: ['int', '+'],
      goal: { prints: ['Load 5 boxes'] },
      ask: 'The customer types 3. Which number will the robot show?', count: r => Number((r.prints[0] || '').match(/\d+/)?.[0] ?? -1),
      options: [3, 5, 6, 32],
      wrong: r => r.prints[0] === 'Load 33 boxes' ? 'input() gives text. The text "3" times 2 is "33".' : '',
      hints: ['input() always gives you text, even when the customer types a number.', 'Which command turns the text "3" into the whole number 3?'],
      learned: 'input() always returns a string. Use int() or float() before you calculate with it.',
      tryNext: 'Remove the line with int(). Read the error message: which two types does it name?'
    },
    {
      id: 'divide', name: 'Fair shares', idea: '// and %', screen: true,
      mission: 'Share 17 parcels fairly between 5 vans. Show the whole number for each van, and how many are left over.',
      code: `total = 17
vans = 5

each = total ____ vans
left = total ____ vans
print(each, "in each van")
print(left, "left over")`,
      gaps: [['/', '//', '%'], ['//', '-', '%']],
      solution: ['//', '%'],
      goal: { prints: ['3 in each van', '2 left over'] },
      ask: 'How many parcels will be left over?', count: r => Number((r.prints[1] || '').split(' ')[0]),
      wrong: r => (r.prints[0] || '').startsWith('3.4') ? 'A single / always gives a float: 3.4. You cannot put 0.4 of a parcel in a van.' : '',
      hints: ['/ divides exactly. // cuts off the part after the point.', '% gives what is left after dividing.'],
      learned: '/ always gives a float. // gives the whole part, and % gives the remainder.',
      tryNext: 'Change total to 20. What does / give now: 4 or 4.0?'
    },
    {
      id: 'order', name: 'The right price', idea: 'order of operators', screen: true,
      mission: 'Each box costs 4 euros plus a stamp for 2 euros. Work out the price for 3 boxes, and show the price of one box as a whole number.',
      code: `price = 4
stamp = 2
boxes = 3

total = ____ * boxes
each = total / boxes
print("Total:", total)
print("Each:", ____(each))`,
      gaps: [['price + stamp', '(price + stamp)', 'stamp + price'], ['float', 'str', 'int']],
      solution: ['(price + stamp)', 'int'],
      goal: { prints: ['Total: 18', 'Each: 6'] },
      ask: 'What will the total be?', options: [10, 14, 18, 24], count: r => Number((r.prints[0] || '').split(' ')[1]),
      wrong: r => r.prints[0] === 'Total: 10' || r.prints[0] === 'Total: 14' ? 'Python multiplies before it adds. Only one of the two numbers was multiplied by 3.' : (r.prints[1] || '').endsWith('.0') ? 'The total is right. But / made a float, so the screen shows 6.0.' : '',
      hints: ['* is stronger than +. What can you use to make + happen first?', 'The result of / is always a float. Which command makes it a whole number?'],
      learned: 'The order is: brackets, **, then * / // %, then + and -. int() cuts off everything after the point.',
      tryNext: 'What does 2 + 3 * 2 ** 2 give? Print it and check.'
    }
  ] },
  { id: 'flow', name: 'Control flow', boss: { id: 'boss2', name: 'Jam-Bot', color: '#8a2f5b', dark: '#6a1f45', text: 'Jam-Bot has blocked the depot with loops that go the wrong way.' }, levels: [
    {
      id: 'for', name: 'Morning round', idea: 'for',
      mission: 'Three parcels wait on the belt. Teach the robot to deliver every one.',
      belts: [['book', 'lamp', 'shoes']],
      code: `parcels = ["book", "lamp", "shoes"]

____ parcel in parcels:
    deliver(____)`,
      gaps: [['if', 'for', 'while'], ['parcels', '"book"', 'parcel']],
      solution: ['for', 'parcel'],
      goal: { van: ['book', 'lamp', 'shoes'] },
      ask: 'How many parcels will be in the van?', count: r => r.van.length,
      hints: ['You want to repeat the same job for each parcel. Which word repeats?', '"parcels" is the whole belt. Inside the loop, "parcel" is the one in the robot\'s hands.'],
      learned: 'A for loop takes one item at a time from a list. The indented lines run once for each item.',
      tryNext: 'Add another parcel to the list, such as "toy", and run it again. The loop code stays the same.'
    },
    {
      id: 'if', name: 'Light or heavy', idea: 'if / else',
      mission: 'The light van takes parcels up to 5 kg, including exactly 5 kg. Heavier parcels go in the heavy van.',
      belts: [[2, 9, 4, 7, 5]],
      code: `parcels = [2, 9, 4, 7, 5]

for weight in parcels:
    if weight ____ 5:
        load_light(weight)
    ____:
        load_heavy(weight)`,
      gaps: [['<', '>', '<=', '=='], ['elif', 'else', 'if']],
      solution: ['<=', 'else'],
      vans: { light: 'Light', heavy: 'Heavy' },
      goal: { light: [2, 4, 5], heavy: [9, 7] },
      ask: 'How many parcels will be in the light van?', count: r => r.light.length,
      wrong: r => r.heavy.includes(5) && r.light.length ? 'The 5 kg parcel went in the heavy van. "Up to 5" includes 5 itself.'
        : r.heavy.includes(2) ? 'Small parcels went in the heavy van. Read your question out loud: is it the right way round?' : '',
      hints: ['Test the edge: what should happen to the parcel that weighs exactly 5?', '"if" and "elif" need a question. One word catches everything that is left, with no question.'],
      learned: '< means less than. <= means less than or equal to. "else" runs when the if question is not true.',
      tryNext: 'Change the limit from 5 to 7. Which parcel changes vans?'
    },
    {
      id: 'continue', name: 'Handle with care', idea: 'continue',
      mission: 'Some boxes are broken. Skip the broken ones, but deliver all the others.',
      belts: [['book', 'broken', 'toy', 'broken', 'lamp']],
      code: `parcels = ["book", "broken", "toy", "broken", "lamp"]

for parcel in parcels:
    if parcel ____ "broken":
        ____
    deliver(parcel)`,
      gaps: [['=', '==', '!='], ['break', 'pass', 'continue']],
      solution: ['==', 'continue'],
      goal: { van: ['book', 'toy', 'lamp'] },
      ask: 'How many parcels will be in the van?', count: r => r.van.length,
      wrong: r => r.van.length === 1 && r.van[0] === 'book' ? 'The robot stopped the whole job at the first broken box. "break" ends the loop. You only want to skip one parcel.'
        : r.van.length === 5 ? 'The broken boxes were delivered too. "pass" does nothing, so the robot carries on to deliver().'
        : r.van.includes('broken') ? 'Only the broken boxes were delivered. Your question is the wrong way round.' : '',
      hints: ['One = stores a value. You want to compare two values.', 'Which word says "leave this one, go to the next"?'],
      learned: '"continue" jumps straight to the next item. The rest of the loop body is skipped for this item only.',
      tryNext: 'Swap "continue" for "pass" and watch what arrives in the van.'
    },
    {
      id: 'break', name: 'Full van', idea: 'break',
      mission: 'The van can carry 10 kg. At the first parcel that does not fit, stop work so that the van can leave.',
      belts: [[4, 3, 2, 6, 1]],
      code: `parcels = [4, 3, 2, 6, 1]
total = 0

for weight in parcels:
    if total + weight > 10:
        ____
    deliver(weight)
    total ____ weight`,
      gaps: [['continue', 'break', 'pass'], ['=', '+=', '-=']],
      solution: ['break', '+='], limit: 10,
      goal: { van: [4, 3, 2] },
      ask: 'How many parcels will be in the van?', count: r => r.van.length,
      wrong: r => r.van.join() === '4,3,2,1' ? 'Close! The robot skipped the 6 kg parcel, but kept working and took the last one. The van must leave at the first parcel that does not fit.'
        : r.van.reduce((a, b) => a + b, 0) > 10 ? 'The van is too heavy! Watch the value of "total" while the code runs. Does it really add up the weights?' : '',
      hints: ['Watch "total" in the robot\'s memory. It should grow after each delivery.', '"continue" skips one parcel. Which word ends the loop completely?'],
      learned: '"break" ends the loop at once. "total += weight" is short for "total = total + weight".',
      tryNext: 'Use "continue" in place of "break". The robot takes one more parcel. Can you say why?'
    },
    {
      id: 'while', name: 'Low battery', idea: 'while', screen: true,
      mission: 'The robot has 1 bar of battery. Charge it, one bar at a time, until it has 5 bars. Then deliver the lamp.',
      code: `battery = 1

while battery ____ 5:
    battery ____ 1
    print("Charging:", battery)
deliver("lamp")`,
      gaps: [['==', '<', '>'], ['=', '-=', '+=']],
      solution: ['<', '+='],
      goal: { van: ['lamp'], prints: ['Charging: 2', 'Charging: 3', 'Charging: 4', 'Charging: 5'] },
      ask: 'How many "Charging" messages will appear?', count: r => r.prints.length,
      wrong: r => !r.prints.length ? 'The loop never started. The robot checks the question before the first round, and the answer was already "no".' : '',
      tips: { Overheated: 'The battery never reaches 5, so the question is always true. Look at the line that changes "battery".' },
      hints: ['A while loop repeats as long as its question is true. When should it go on?', 'Something inside the loop must change, or it never stops.'],
      learned: '"while" checks its question before every round. If nothing in the loop changes the answer, it runs forever.',
      tryNext: 'Swap the two lines inside the loop. Which numbers do you see now?'
    },
    {
      id: 'nested', name: 'Two rows', idea: 'range and nested loops',
      mission: 'Load two rows. Each row has the boxes 1, 2 and 3, in this order.',
      code: `for row in range(____):
    for box in range(1, ____):
        deliver(box)`,
      gaps: [['1', '3', '2'], ['3', '4', '2']],
      solution: ['2', '4'],
      goal: { van: [1, 2, 3, 1, 2, 3] },
      ask: 'How many boxes will be in the van?', options: [3, 4, 6, 8], count: r => r.van.length,
      wrong: r => !r.van.includes(3) ? 'Box 3 is missing. range() stops before its end number.' : r.van.length > 6 ? 'Too many rows. range(3) gives 0, 1 and 2: that is three rounds.' : 'Only one row was loaded. How often must the outer loop run?',
      hints: ['range(1, 3) gives 1 and 2. The end number is not included.', 'The inner loop runs completely for every round of the outer loop.'],
      learned: 'range(start, stop) never includes stop. The inner loop starts again from the beginning in each outer round.',
      tryNext: 'Write deliver(row) in place of deliver(box). Which numbers do you expect?'
    },
    {
      id: 'else', name: 'The golden parcel', idea: 'loop else (bonus)',
      mission: 'Find the golden parcel, deliver it and stop. If the belt has no gold, print the message. Your code must work on both belts.',
      belts: [['book', 'gold', 'lamp'], ['toy', 'shoes']],
      code: `# parcels comes from the belt

for parcel in parcels:
    if parcel == "gold":
        deliver(parcel)
        ____
____:
    print("No gold today")`,
      gaps: [['pass', 'continue', 'break'], ['elif', 'if parcel', 'else']],
      solution: ['break', 'else'],
      goals: [{ van: ['gold'] }, { prints: ['No gold today'] }],
      ask: 'Count both belts. How many times will the message appear?', count: r => r.prints.length,
      wrong: r => r.belt === 0 && r.prints.length ? 'The robot found the gold, but still said "No gold today". The loop must end early, so that the last block is skipped.' : '',
      hints: ['In Python, a loop can have its own "else". It runs only if the loop was not stopped by break.', 'Look at the left edge: the last block lines up with "for", not with "if".'],
      learned: 'The else of a loop runs when the loop finishes normally. After "break", it is skipped.',
      tryNext: 'Move "else" four spaces to the right (and its print line too). Now it belongs to "if". What changes?'
    }
  ] },
  { id: 'data', name: 'Collections', boss: { id: 'boss3', name: 'Tangle', color: '#2f7a4f', dark: '#1f5a38', text: 'Tangle has mixed up all the boxes, labels and lists.' }, levels: [
    {
      id: 'lists', name: 'First and last', idea: 'list positions',
      mission: 'One more item arrives on the shelf. Then deliver the first item and the last item.',
      code: `shelf = ["book", "lamp", "toy"]
shelf.append("shoes")

deliver(shelf[____])
deliver(shelf[____])`,
      gaps: [['1', '"book"', '0'], ['4', '-1', '2']],
      solution: ['0', '-1'],
      goal: { van: ['book', 'shoes'] },
      ask: 'How many items will the shelf have at the end?', count: r => Python.size(r.vars.shelf ?? []),
      wrong: r => r.van[0] === 'lamp' ? 'The lamp is the second item. Python starts counting at 0.' : r.van[1] === 'toy' ? 'The toy was last at the start, but the shoes came after it.' : '',
      tips: { IndexError: 'There are 4 items, at the positions 0, 1, 2 and 3. A minus sign counts from the end.' },
      hints: ['The first position is not 1.', 'Position -1 is always the last item, however long the list is.'],
      learned: 'Lists count from 0. Negative positions count from the end: -1 is the last item. append() adds at the end.',
      tryNext: 'Use shelf.insert(0, "toy") in place of the append line. What is first now?'
    },
    {
      id: 'copies', name: 'Two name tags', idea: 'lists and copies', screen: true,
      mission: 'Tuesday starts with the same parcels as Monday. Add a toy to Tuesday only. Monday must not change.',
      code: `monday = ["book", "lamp"]
tuesday = ____
tuesday.____("toy")

print("Monday:", len(monday))
print("Tuesday:", len(tuesday))`,
      gaps: [['monday', '"monday"', 'monday.copy()'], ['add', 'append', 'insert']],
      solution: ['monday.copy()', 'append'],
      goal: { prints: ['Monday: 2', 'Tuesday: 3'] },
      ask: 'How many parcels should Monday have at the end?', count: r => Python.size(r.vars.monday ?? []),
      wrong: r => r.prints[0] === 'Monday: 3' ? 'Monday changed too! Look at the memory: there is only one box, and it has two name tags.' : '',
      hints: ['tuesday = monday does not make a second list. It puts a second name tag on the same box.', 'Lists use append() to add at the end. add() belongs to sets.'],
      learned: '"b = a" gives the same list a second name. "b = a.copy()" or "b = a[:]" makes a new list.',
      tryNext: 'Use "tuesday = monday" and press Step. Watch the name tags in the robot\'s memory.'
    },
    {
      id: 'slices', name: 'The lightest three', idea: 'sort and slices',
      mission: 'Deliver the three lightest parcels, starting with the lightest.',
      code: `queue = [7, 2, 9, 4, 5]
queue.____()

for weight in queue[____]:
    deliver(weight)`,
      gaps: [['reverse', 'sorted', 'sort'], ['1:3', ':3', '3:']],
      solution: ['sort', ':3'],
      goal: { van: [2, 4, 5] },
      ask: 'What will the heaviest parcel in the van weigh?', options: [4, 5, 7, 9], count: r => Math.max(...r.van, 0),
      wrong: r => r.van.length === 2 && r.van[0] === 4 ? '[1:3] starts at position 1, so the lightest parcel stayed behind.' : r.van.join() === '7,9' ? '[3:] starts at position 3 and goes to the end. You need the beginning of the list.' : r.van.length ? 'reverse() only turns the list around. It does not sort by size.' : '',
      tips: { AttributeError: 'sorted() is a command of its own: sorted(queue). The list itself has the command .sort().' },
      hints: ['.sort() changes the list itself, from small to big.', '[:3] means: from the start, up to but not including position 3.'],
      learned: 'A slice [start:stop] leaves out stop. list.sort() changes the list and returns None. sorted(list) returns a new list.',
      tryNext: 'Use queue.sort(reverse=True). Which three parcels go in the van now?'
    },
    {
      id: 'tuples', name: 'The locked address', idea: 'tuples', screen: true,
      mission: 'An address is stored in a tuple. Unpack it into two names, and then make a longer tuple with the country.',
      code: `address = ("Berlin", 12)
city, number = ____

address = address + ____
print(city, number)
print("Parts:", len(address))`,
      gaps: [['address[0]', 'address', '"Berlin"'], ['("Germany")', '["Germany"]', '("Germany",)']],
      solution: ['address', '("Germany",)'],
      goal: { prints: ['Berlin 12', 'Parts: 3'] },
      ask: 'How many parts will the address have at the end?', count: r => Python.size(r.vars.address ?? ''),
      tips: { TypeError: 'You can only add a tuple to a tuple. For a tuple with one item, the comma matters: ("Germany",)', ValueError: 'The text "Berlin" has 6 letters, but there are only 2 names on the left.' },
      hints: ['The right side must have exactly two values, one for each name.', 'Brackets alone do not make a tuple. The comma does.'],
      learned: 'You cannot change a tuple, but you can build a new one. A tuple with one item needs a comma: ("a",).',
      tryNext: 'Add the line address[0] = "Hamburg" at the end. What does Python say?'
    },
    {
      id: 'sets', name: 'No doubles', idea: 'sets',
      mission: 'The scanner read some codes twice. Deliver every code only once.',
      code: `scans = ["A1", "B2", "A1", "C3", "B2"]
seen = ____

for code in scans:
    if code ____ seen:
        seen.add(code)
        deliver(code)`,
      gaps: [['{}', '[]', 'set()'], ['in', '==', 'not in']],
      solution: ['set()', 'not in'],
      goal: { van: ['A1', 'B2', 'C3'] },
      ask: 'How many parcels will be in the van?', count: r => r.van.length,
      wrong: r => !r.van.length ? 'Nothing was delivered. At the start "seen" is empty, so no code is in it yet.' : '',
      tips: { AttributeError: 'Only sets have the command .add(). Empty curly brackets {} make a dictionary, not a set.' },
      hints: ['{} is an empty dictionary. An empty set needs its own command.', 'The robot should deliver a code when it has not seen it before.'],
      learned: 'A set keeps each value only once and is quick to search. An empty set is set(), because {} is a dictionary.',
      tryNext: 'Print len(set(scans)) at the end. Can you see a shorter way to count the different codes?'
    },
    {
      id: 'dicts', name: 'Who lives where?', idea: 'dictionaries', screen: true,
      mission: 'Cara has moved into room 9. Add her to the list, and then show every name with its room.',
      code: `rooms = {"Ana": 4, "Ben": 7}
rooms[____] = 9

for name, room in rooms.____():
    print(name, "->", room)`,
      gaps: [['Cara', '"Cara"', '9'], ['keys', 'values', 'items']],
      solution: ['"Cara"', 'items'],
      goal: { prints: ['Ana -> 4', 'Ben -> 7', 'Cara -> 9'] },
      ask: 'How many lines will be printed?', count: r => r.prints.length,
      wrong: r => r.prints.at(-1) === '9 -> 9' ? 'The key is the name, not the room number: rooms[key] = value.' : '',
      tips: { ValueError: 'keys() gives only names, such as "Ana". Python then tries to split the three letters into two names.', TypeError: 'values() gives only the room numbers. You need the name and the room together.' },
      hints: ['The name is text, so it needs quote marks.', 'You want key and value together, as pairs.'],
      learned: 'dictionary[key] = value adds a pair or changes it. items() gives key and value together.',
      tryNext: 'Write rooms["Ana"] = 5 before the loop. Does Ana appear twice?'
    },
    {
      id: 'strings', name: 'The label printer', idea: 'strings', screen: true,
      mission: 'The label is untidy. Remove the spaces at both ends, split it at the dash, and print a clean label. Then print the last letter of the city.',
      code: `label = "  berlin-12  "
clean = label.____()
city, number = clean.split(____)

print(f"{city.upper()} no. {number}")
print(city[-1])`,
      gaps: [['upper', 'split', 'strip'], ['" "', '"-"', '""']],
      solution: ['strip', '"-"'],
      goal: { prints: ['BERLIN no. 12', 'n'] },
      ask: 'What will city[-1] show?', options: ['b', 'n', 'berlin', 'an error'], count: r => r.prints[1],
      wrong: r => (r.prints[0] || '').includes('  ') ? 'The spaces are still there. upper() makes big letters, but does not remove anything.' : '',
      tips: { AttributeError: 'split() gives a list. A list does not have the commands of a string.', ValueError: 'split() must give exactly two parts here. Which sign is between the city and the number?' },
      hints: ['One command removes spaces at the start and at the end.', 'Look at the label: what is between "berlin" and "12"?'],
      learned: 'String commands return a new string and never change the old one. In an f-string, Python fills the { } with values.',
      tryNext: 'Print label at the end. Has it changed?'
    }
  ] },
  { id: 'functions', name: 'Functions and errors', boss: { id: 'boss4', name: 'Crash', color: '#b5562a', dark: '#87391a', text: 'Crash throws errors at everyone. Catch them all!' }, levels: [
    {
      id: 'return', name: 'The tape machine', idea: 'return',
      mission: 'The machine puts tape on a parcel, which makes it 1 kg heavier. Send the new weight back and deliver it.',
      code: `def add_tape(weight):
    ____

total = add_tape(4)
deliver(____)`,
      gaps: [['print(weight + 1)', 'weight + 1', 'return weight + 1'], ['weight', 'total', 'add_tape']],
      solution: ['return weight + 1', 'total'],
      goal: { van: [5] },
      ask: 'What will the parcel weigh?', count: r => r.van[0],
      tips: { RobotError: 'Look at "total" in the robot\'s memory. If it is None, the function did not send anything back.', NameError: 'The name "weight" lives only inside the function. Outside, nobody knows it.' },
      hints: ['print() shows a value on the screen. It does not give the value back.', 'The result of the function was stored under a name. Which one?'],
      learned: '"return" sends a value back to the place of the call. Without it, the function gives back None.',
      tryNext: 'Write a second line print("Done") after the return. Does it ever run?'
    },
    {
      id: 'defaults', name: 'Fragile!', idea: 'default values', screen: true,
      mission: 'Most parcels are not fragile, so that should be the default. The lamp is fragile and needs a warning.',
      code: `def pack(item, fragile=____):
    if fragile:
        print("Careful:", item)
    deliver(item)

pack("book")
pack("lamp", ____)`,
      gaps: [['True', '"no"', 'False'], ['True=fragile', 'item=True', 'fragile=True']],
      solution: ['False', 'fragile=True'],
      goal: { van: ['book', 'lamp'], prints: ['Careful: lamp'] },
      ask: 'How many warnings will be printed?', count: r => r.prints.length,
      wrong: r => r.prints.length === 2 ? 'The book got a warning too. The default must mean "no". Careful: the text "no" is not empty, so for Python it counts as true.' : '',
      tips: { TypeError: '"lamp" is already the value for item. The second value belongs to the other parameter.' },
      hints: ['The default is used when the call gives no value.', 'In the call, write the name of the parameter, then =, then the value.'],
      learned: 'A default value makes a parameter optional. In a call, name=value says clearly which parameter you mean.',
      tryNext: 'Call pack(fragile=True, item="toy"). Does the order matter?'
    },
    {
      id: 'scope', name: 'The shared counter', idea: 'local and global', screen: true,
      mission: 'Every scan must raise the same counter by 1. Scan twice, and then show the number.',
      code: `count = 0

def scan():
    ____ count
    count += 1

scan()
scan()
print("Scanned:", ____)`,
      gaps: [['return', 'import', 'global'], ['scan()', 'count', 'scan']],
      solution: ['global', 'count'],
      goal: { prints: ['Scanned: 2'] },
      ask: 'What will the counter show?', count: r => Number((r.prints[0] || '').split(' ')[1]),
      wrong: r => r.prints[0] === 'Scanned: None' ? 'scan() returns nothing, so print() shows None. Which name holds the number?' : '',
      tips: { UnboundLocalError: 'Because the function changes "count", Python makes it a local name. One word says: use the name from outside.' },
      hints: ['A function that stores a value makes a new local name, unless you say otherwise.', 'The number is stored in a variable. You do not need another scan to show it.'],
      learned: 'Names that you store inside a function are local. "global count" uses the name from outside instead.',
      tryNext: 'Remove the "global" line and read the error. Which name has no value yet?'
    },
    {
      id: 'args', name: 'As many as you like', idea: '*args', screen: true,
      mission: 'The function must accept any number of parcels after the van\'s name. Deliver them all and print how many there were.',
      code: `def load(van, ____):
    for item in items:
        deliver(item)
    return len(items)

number = load("Van 7", "book", "toy", "lamp")
print(____)`,
      gaps: [['items', '**items', '*items'], ['items', 'number', 'van']],
      solution: ['*items', 'number'],
      goal: { van: ['book', 'toy', 'lamp'], prints: ['3'] },
      ask: 'Which number will be printed?', count: r => Number(r.prints[0]),
      tips: { TypeError: 'The call sends 4 values, but the function has room for only 2. One star collects all the extra values.', NameError: 'This name lives only inside the function. What did you store outside?' },
      hints: ['One star collects extra values in a tuple. Two stars collect name=value pairs in a dictionary.', 'The function returns the number. Where did you store it?'],
      learned: '*args collects extra values in a tuple. **kwargs collects extra name=value pairs in a dictionary.',
      tryNext: 'Call load("Van 8") with no parcels at all. What is printed?'
    },
    {
      id: 'try', name: 'The unreadable note', idea: 'try / except', screen: true,
      mission: 'The weights were written by hand, and one is not a number. Deliver the good ones as whole numbers, and print a message for the bad one.',
      code: `notes = ["4", "two", "6"]

for note in notes:
    try:
        deliver(____(note))
    except ____:
        print("Cannot read", note)`,
      gaps: [['str', 'float', 'int'], ['TypeError', 'KeyError', 'ValueError']],
      solution: ['int', 'ValueError'],
      goal: { van: [4, 6], prints: ['Cannot read two'] },
      ask: 'How many parcels will be in the van?', count: r => r.van.length,
      wrong: r => r.van.length === 3 ? 'str() never fails, so the text "two" went in the van.' : r.van.length === 2 ? 'float() makes 4.0 and 6.0. The mission asks for whole numbers.' : '',
      tips: { ValueError: 'An error was not caught. The type after "except" must match the error: int("two") has the right type, but a bad value.' },
      hints: ['int("two") fails. Read the name of the error in the message.', 'TypeError: wrong kind of thing. ValueError: right kind of thing, but a bad value.'],
      learned: 'Python jumps from the error straight to the matching "except". If no type matches, the program stops.',
      tryNext: 'Add the text "" to the list. Is it caught too?'
    }
  ] },
  { id: 'files', name: 'Files and modules', boss: { id: 'boss5', name: 'Shredder', color: '#5b5b6e', dark: '#3e3e50', text: 'Shredder wants to destroy the delivery records.' }, levels: [
    {
      id: 'textfile', name: 'The logbook', idea: 'text files', files: { 'log.txt': 'book\ntoy\n' },
      mission: 'Add the lamp to the end of the logbook without losing the old lines. Then deliver every item without its line break.',
      code: `with open("log.txt", ____) as file:
    file.write("lamp\\n")

with open("log.txt") as file:
    for line in file:
        deliver(line.____())`,
      gaps: [['"w"', '"r"', '"a"'], ['split', 'strip', 'upper']],
      solution: ['"a"', 'strip'],
      goal: { van: ['book', 'toy', 'lamp'] },
      ask: 'How many items will be in the van?', count: r => r.van.length,
      wrong: r => r.van.length === 1 ? 'The old lines are gone! Mode "w" empties the file first.' : r.van.some(x => String(x).includes('\n')) ? 'Every label still ends with \\n, the line break.' : '',
      tips: { UnsupportedOperation: 'Mode "r" is only for reading. You want to add something.', RobotError: 'split() makes a list. The robot wants a single piece of text.' },
      hints: ['w = write new, a = add at the end, r = read.', 'Each line from a file ends with \\n. Which command cleans both ends of a text?'],
      learned: '"w" empties the file, "a" adds at the end, "r" only reads. "with" closes the file for you.',
      tryNext: 'Use "w" and look at the file in the robot\'s memory. What happened to the book?'
    },
    {
      id: 'csv', name: 'The order table', idea: 'CSV files', screen: true, files: { 'orders.csv': 'book,2\nsofa,9\ntable,7\n' },
      mission: 'Each line of the table has an item and its weight. Print a message for every item that weighs more than 5 kg.',
      code: `import csv

with open("orders.csv") as file:
    for row in csv.____(file):
        if ____ > 5:
            print(row[0], "is heavy")`,
      gaps: [['read', 'writer', 'reader'], ['row[1]', 'int(row[0])', 'int(row[1])']],
      solution: ['reader', 'int(row[1])'],
      goal: { prints: ['sofa is heavy', 'table is heavy'] },
      ask: 'How many messages will be printed?', count: r => r.prints.length,
      tips: { TypeError: 'Everything in a CSV file is text, even the numbers. And only csv.reader() gives you rows.', ValueError: 'row[0] is the name of the item. Where is the weight?', AttributeError: 'The csv module has the commands reader() and writer().' },
      hints: ['You want to read rows, not write them.', 'row[0] is the item, row[1] is the weight, but it is still text.'],
      learned: 'csv.reader() gives each row as a list of strings. Turn numbers into int or float yourself.',
      tryNext: 'Print row at the start of the loop. Can you see the quote marks around the numbers?'
    },
    {
      id: 'modules', name: 'The surprise gift', idea: 'math and random', screen: true,
      mission: 'Each van holds 5 boxes. Work out how many vans you need for 17 boxes, so that nothing stays behind. Then pick one gift by chance and deliver it.',
      code: `import math
import random

boxes = 17
vans = math.____(boxes / 5)
print("Vans needed:", vans)

random.seed(7)
gift = random.____(["book", "toy", "lamp"])
deliver(gift)`,
      gaps: [['floor', 'sqrt', 'ceil'], ['sample', 'random', 'choice']],
      solution: ['ceil', 'choice'],
      goal: { van: ['toy'], prints: ['Vans needed: 4'] },
      ask: 'How many vans will you need?', count: r => Number((r.prints[0] || '').split(' ')[2]),
      wrong: r => r.prints[0] === 'Vans needed: 3' ? 'Three vans hold only 15 boxes. Two boxes stay behind.' : '',
      tips: { TypeError: 'random() gives a number between 0 and 1 and takes no list. sample() also needs to know how many. Which command picks exactly one?' },
      hints: ['floor() goes down, ceil() goes up to the next whole number.', 'You want one item from the list.'],
      learned: 'ceil() rounds up, floor() rounds down. choice() picks one item. With the same seed(), "chance" gives the same result every time.',
      tryNext: 'Change the seed from 7 to another number. Do you get another gift?'
    }
  ] }
];
const LEVELS = WORLDS.flatMap(w => w.levels);
if (typeof module !== 'undefined') module.exports = { WORLDS, LEVELS };
