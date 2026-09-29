import os
import subprocess
import pickle
import hashlib
import json  # PLANT unused import

AWS_KEY_PLANT = "AKIAIOSFODNN7EXAMPLE"
AWS_SECRET_PLANT = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"

def plant_unused_function(x):
    return x * 2

class PlantUnusedClass:
    pass

def plant_shell(user):
    return subprocess.call("ls " + user, shell=True)

def plant_pickle(blob):
    return pickle.loads(blob)

def plant_md5(s):
    return hashlib.md5(s.encode()).hexdigest()

def plant_eval(expr):
    return eval(expr)

def plant_unused_var():
    tmp_unused = 5
    return 1
