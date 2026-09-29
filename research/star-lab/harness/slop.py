import re,sys
P={'em_dash':r'—','delve':r'\bdelv','tapestry':r'tapestr','seamless':r'seamless','robust':r'\brobust','leverage':r'\bleverag','game_changer':r'game[- ]chang','not_just':r"not (just|only) [^.]{1,60}(but|—)",'worth_noting':r"worth noting|it'?s important to note",'transitions':r'\b(Moreover|Furthermore|Additionally|In conclusion|Ultimately)\b','landscape':r'landscape|realm|ever-evolving','elevate':r'\b(elevat|empower|unlock|supercharg)','emoji':r'[\U0001F300-\U0001FAFF✨✅]','heres':r"here'?s the (thing|kicker)"}
def score(t): return {k:len(re.findall(v,t,re.I)) for k,v in P.items()}
if __name__=='__main__': s=score(open(sys.argv[1]).read()); print(sum(s.values()),s)
