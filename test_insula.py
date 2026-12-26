import unittest,json
from pathlib import Path
from suite import grade,cases
class Tests(unittest.TestCase):
    def test_grade(self):
        self.assertTrue(grade('x ** 2','#0'))
        self.assertFalse(grade("open('file')",'#0'))
        self.assertFalse(grade('x+5','#1'))
        self.assertFalse(grade('mango','=MANGO'))
        self.assertFalse(grade('A ferry','fe'))
    def test_rows(self):
        self.assertEqual(len(cases),24)
        for p in Path('results').glob('final-*.json'):
            self.assertEqual([q for q,_ in cases],[r['q'] for r in json.loads(p.read_text(encoding='utf8'))])
    def test_data(self):
        data=json.loads(Path('site/data.json').read_text())
        self.assertEqual(len(data),16)
        for d in data:
            v=d['values']
            self.assertTrue(all(b[0]==a[0]+1 for a,b in zip(v,v[1:])))
            self.assertTrue(all(y>=0 and (y<=100 or d['unit']=='people') for _,y in v))
        self.assertAlmostEqual(sum(y for _,y in data[0]['values'][-3:])/3,124539003.33333333)
