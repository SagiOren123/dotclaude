import re,json,random
def facts(name,text):
    F=[]
    if name.startswith('pytest'): F=['test_case_017','test_case_042','test_case_063','math broke in case 42','3 failed']
    elif name.startswith('git_log'):
        F=re.findall(r'^commit ([0-9a-f]{7})',text,re.M)[:3]+[l.strip() for l in text.split('\n') if l.startswith('    ') and l.strip()][:2]
    elif name.startswith('git_diff'):
        F=sorted(set(re.findall(r'^diff --git a/(\S+)',text,re.M)))
    elif name.startswith('grep'):
        F=sorted(set(l.split(':')[0] for l in text.split('\n') if l))
    elif name.startswith('find'):
        L=[l for l in text.split('\n') if l]; random.seed(1); F=[l.rsplit('/',1)[-1] for l in random.sample(L,12)]
    elif name.startswith('api'):
        F=['NandhaKishorM/laya','fallow-rs/fallow','4010','waitdeadai/no-vibes','govctl-org/govctl','305']
    return F
