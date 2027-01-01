#!/usr/bin/env python3
import itertools, re, os, sys
ok = True
def chk(name, cond):
    global ok
    print(("PASS " if cond else "FAIL ") + name)
    ok &= bool(cond)
here = os.path.dirname(os.path.abspath(__file__))

# P1
CAB = {"نجمة":4,"هلال":7,"مثلث":2,"مربع":9,"دائرة":5,"معيّن":1}
MSG = ["مربع","نجمة","دائرة","مثلث"]
code = "".join(str(CAB[s]) for s in MSG)
chk("P1 injective chart", len(set(CAB.values()))==6)
chk("P1 msg distinct", len(set(MSG))==4)
chk("P1 code 9452 and not palindromic", code=="9452" and code!=code[::-1])

# P2
AL = dict(zip("أبتثجحخدذرزسشصضطظعغفقكلمنهوي",
 "أرز برد تلفريك ثلج جبل حبل خيمة دخان ذئب ريح زهر سحاب شتاء صنوبر ضباب طريق ظل عاصفة غيم فجر قمة كابل ليل مطر نسر هواء وادي يمام".split()))
chk("P2 alphabet 28 unique", len(AL)==28 and len(set(AL.values()))==28 and all(w[0]==k for k,w in AL.items()))
words = ["أرز","ليل","(جبل)","حبل","طريق","(ريح)","برد"]
inv = {w:k for k,w in AL.items()}
dec = "".join(inv[w] for w in words if not w.startswith("("))
wrong = "".join(inv[w.strip("()")] for w in words)
chk("P2 decode الحطب", dec.replace("أ","ا")=="الحطب" and wrong!=dec)

# P3
P = {"بيك آب":("م","63914"),"فان":("ب","28573"),"سامر":("ج","64397"),"خالد":("هـ","65304"),"لينا":("ن","62391"),"رنا":("ر","41768")}
c = [k for k,(l,d) in P.items() if d[0]=="6" and d[2]=="3" and "9" in d and int(d[-1])%2==1 and int(d[-1])>5]
chk("P3 unique سامر", c==["سامر"])
c1=[k for k,(l,d) in P.items() if d[0]=="6" and d[2]=="3"]
chk("P3 each clue needed", len(c1)==3 and len([k for k in c1 if "9" in P[k][1]])==2)

# P4
face = {1:"S",2:"N",3:"S",4:"N",5:"S"}
cl = {"خالد":2,"رنا":4,"لينا":3}
liars=[k for k,r in cl.items() if face[r]=="S"]
chk("P4 unique لينا", liars==["لينا"])

# P5
A=dict(zip("أبجدهوزح",["فولاذ مجدول","ست","فولاذي","الأسلاك الجبلية","مختبر مستقل","قبل الشحن","بت7","صالح"]))
B=dict(zip("أبجدهوزح",["فولاذ مجدول","ست","ليفي","الأسلاك الجبلية","قسم الجودة","بعد الشحن","بت7","صالح"]))
chk("P5 diff ج هـ و", sorted(k for k in A if A[k]!=B[k])==sorted("جهو"))

# P6
S = {"ج":"إلى الشركة المورّدة: وصلتني نتيجة","و":"نتيجة المختبر، والشهادة المعلّقة","ب":"المعلّقة بالصالة لا تطابق العيّنة","د":"العيّنة. أريد مواجهة المسؤول عنها","أ":"عنها شخصياً بعدما ينام الكل","ه":"الكل. نلتقي في غرفة المحرّك، وحدنا"}
def fw(t): return re.findall(r"[\w\u0600-\u06FF]+",t)[0]
def lw(t): return re.findall(r"[\w\u0600-\u06FF]+",t)[-1]
sols=[p for p in itertools.permutations(S) if all(lw(S[p[i]])==fw(S[p[i+1]]) for i in range(5))]
chk("P6 unique order", sols==[tuple("جوبدأه")])

# files
def read(n): return open(os.path.join(here,n),encoding="utf-8").read()
ps = re.findall(r"^## صفحة (\d+)", read("PAGE_SPECS.md"), re.M)
chk("pages <=50", 0<len(ps)<=50 and [int(x) for x in ps]==list(range(1,len(ps)+1)))
im = [int(x) for x in re.findall(r"^## صورة (\d+)", read("IMAGE_SPECS.md"), re.M)]
chk("images 18..28 sequential", im==list(range(1,len(im)+1)) and 18<=len(im)<=28)
used=set()
for m in re.findall(r"- الصور: ([^\n]+)", read("PAGE_SPECS.md")):
    used |= {int(x) for x in re.findall(r"\d+", m)}
chk("all images used", used==set(im))
names=["حسن","علي","خالد","ياسر","سامر","زينب","رنا","لينا","مريم"]
chk("names distinct initials", len({n[0] for n in names})==9)
chk("no banned names", not set(names)&set("توفيق ماجد هدى رياض دعاء طارق نور وائل سمر غادة".split()))
print("ALL PASS" if ok else "SOME FAIL")
sys.exit(0 if ok else 1)
