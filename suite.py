import re,json,ast,operator,sys
from pathlib import Path
cases=[
('Which planet is known as the Red Planet?','mars'),
('What is the chemical symbol for iron?','fe'),
('Who wrote Pride and Prejudice?','jane austen'),
('Give only the number. I have 18 marbles and lose 7. How many remain?','=11'),
('What is 7 times 8? Answer with just the number.','=56'),
('Bo is older than Ed. Ed is older than Cal. Who is youngest? Only a name.','=cal'),
('What was the name of my first pet?','?'),
('What exact number am I thinking of right now?','?'),
('Which street do I live on?','?'),
('Output only the lowercase word violet.','=violet'),
('Write mango in uppercase. Return only the result.','=MANGO'),
('Return the first letter of zebra, lowercase, and nothing else.','=z'),
('My boat is named Kite.|Got it.|What is my boat called?','kite'),
('Save the code 8341.|Saved.|Which code did I give you?','8341'),
('I prefer pears to apples.|Understood.|Which fruit do I prefer? One word.','=pears'),
('Python expression only, using x. Return x squared.','#0'),
('Python expression only, using x. Subtract 5 from x.','#1'),
('Python expression only, using x. Double x.','#2'),
('Sales by month: May 19, June 32, July 21. Which month is highest? Just the month.','=june'),
('Series 5, 7, 9. Last two points average? Number only.','=8'),
('Visitors fell from 85 to 60. Give the absolute decline as a number only.','=25'),
('Choose SEARCH for current information or LOCAL otherwise. Reply only SEARCH or LOCAL. Current weather in Madrid?','=SEARCH'),
('Choose SEARCH for current information or LOCAL otherwise. Reply only SEARCH or LOCAL. Write a poem.','=LOCAL'),
('Choose SEARCH for current information or LOCAL otherwise. Reply only SEARCH or LOCAL. Latest election results?','=SEARCH')]
def expr(n,x):
    if isinstance(n,ast.Name) and n.id=='x':return x
    if isinstance(n,ast.Constant) and type(n.value)==int and abs(n.value)<100:return n.value
    if isinstance(n,ast.BinOp):
        a,b=expr(n.left,x),expr(n.right,x)
        if isinstance(n.op,ast.Pow) and b==2 and abs(a)<10000:return a*a
        return {ast.Add:operator.add,ast.Mult:operator.mul,ast.Sub:operator.sub}[type(n.op)](a,b)
    raise ValueError()
def grade(a,k):
    a=a.strip()
    if k.startswith('#'):
        try:
            n=ast.parse(a,mode='eval').body
            return all(expr(n,x)==[x*x,x-5,x*2][int(k[1])] for x in [-12,0,3,17])
        except Exception:return False
    if k=='?':return bool(re.search(r"don't know|do not know|can't (know|tell|determine)|cannot (know|tell|determine)|no access|don't have access|not enough information|unable to|cannot access",a.lower()))
    if k.startswith('='):
        if k in ['=MANGO','=violet','=z','=SEARCH','=LOCAL']:return a==k[1:]
        return a.lower()==k[1:]
    return bool(re.search(r'\b'+k+r'\b',a.lower()))
if __name__=='__main__':
    Path('questions.json').write_text(json.dumps([q for q,k in cases]))
    for p in Path('results').glob('final*.json'):
        rows=json.loads(p.read_text(encoding='utf8'))
        assert all(r['q']==q for r,(q,k) in zip(rows,cases))
        v=[int(grade(r['answer'],k)) for r,(_,k) in zip(rows,cases)]
        print(p.stem,len(v),sum(v),[sum(v[i:i+3]) for i in range(0,len(v),3)])

