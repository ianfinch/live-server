SHELL := bash
.DEFAULT_GOAL := all

.PHONY: all
all: 
	mkdir -p $(HOME)/.local
	mkdir -p $(HOME)/.local/bin
	ln -s $(CURDIR)/bin/md-server $(HOME)/.local/bin/md-server
