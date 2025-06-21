(function (global, factory) {
    typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
    typeof define === 'function' && define.amd ? define(['exports'], factory) :
    (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.Tablesmith = {}));
})(this, (function (exports) { 'use strict';

    /******************************************************************************
    Copyright (c) Microsoft Corporation.

    Permission to use, copy, modify, and/or distribute this software for any
    purpose with or without fee is hereby granted.

    THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
    REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
    AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
    INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
    LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
    OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
    PERFORMANCE OF THIS SOFTWARE.
    ***************************************************************************** */
    /* global Reflect, Promise, SuppressedError, Symbol */


    function __awaiter(thisArg, _arguments, P, generator) {
        function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
        return new (P || (P = Promise))(function (resolve, reject) {
            function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
            function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
            function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
            step((generator = generator.apply(thisArg, _arguments || [])).next());
        });
    }

    typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
        var e = new Error(message);
        return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
    };

    /**
     * Base implementation with default method implementations.
     */
    class BaseTSExpression {
        isRerollable() {
            return false;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                throw Error('Method not implemented.');
            });
        }
        getExpression() {
            throw Error('Method not implemented.');
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        setGroup(group) {
            // empty
        }
    }

    /**
     * Simple Base implementation with some convenience methods implemented.
     */
    class BaseTSExpressionResult {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        reroll() {
            return __awaiter(this, void 0, void 0, function* () {
                // empty
            });
        }
        condense() {
            return this;
        }
        isEmpty() {
            throw Error('Not implemented, needs to be defined in subclass!');
        }
        isRerollable() {
            return false;
        }
        isNote() {
            return false;
        }
        isText() {
            return false;
        }
        isCollection() {
            return false;
        }
        asString() {
            throw Error('Not implemented, needs to be defined in subclass!');
        }
        trim() {
            return this.asString().trim();
        }
        asNumber() {
            const num = Number.parseFloat(this.asString());
            if (Number.isNaN(num))
                throw Error(`Could not parse number as float '${this.asString()}'!`);
            return num;
        }
        asInt() {
            const num = Number.parseInt(this.asString());
            if (Number.isNaN(num))
                throw Error(`Could not parse number as int '${this.asString()}'!`);
            return num;
        }
    }
    /**
     * Single results are the leaves of the tables, normally plain text.
     */
    class SingleTSExpressionResult extends BaseTSExpressionResult {
        constructor(result) {
            super();
            this.result = `${result}`;
        }
        isText() {
            return true;
        }
        isEmpty() {
            return this.result.length === 0;
        }
        asString() {
            return this.result;
        }
    }
    /**
     * Single results are the leaves of the tables, normally plain text.
     */
    class NoteTSExpressionResult extends BaseTSExpressionResult {
        constructor(evalcontext, text, inputTextExpression) {
            super();
            this.evalcontext = evalcontext;
            this.inputTextExpression = inputTextExpression;
            this.uuid = this.evalcontext.storeNote(this);
            this.text = text;
        }
        isNote() {
            return true;
        }
        isEmpty() {
            return this.text.asString().length === 0;
        }
        asString() {
            return this.text.asString();
        }
        reroll() {
            return __awaiter(this, void 0, void 0, function* () {
                if (this.text) {
                    if (!this.evalcontext)
                        throw Error('evalcontext not set for note!');
                    this.text = yield this.inputTextExpression.evaluate(this.evalcontext);
                }
            });
        }
    }
    /**
     * A rerollable result is always a single result containing at least on other result, that is rerolled.
     * If reroll is not set the object acts as a collection for compatibility reasons.
     * The other result may be a TSExpressionResultCollection.
     */
    class RerollableTSExpressionResult extends BaseTSExpressionResult {
        constructor(evalcontext, result, expression) {
            super();
            this.expression = expression;
            this.result = result;
            this.results = [this.result];
            if (this.expression) {
                this.evalcontext = evalcontext.clone();
                this.uuid = this.evalcontext.storeRerollable(this);
            }
            else
                this.results = [result];
        }
        isEmpty() {
            var _a, _b;
            return !((_a = this.result) === null || _a === void 0 ? void 0 : _a.isRerollable()) && ((_b = this.result) === null || _b === void 0 ? void 0 : _b.asString().length) === 0;
        }
        asString() {
            return this.result.asString();
        }
        isRerollable() {
            return this.expression !== undefined;
        }
        isCollection() {
            return this.expression === undefined;
        }
        reroll() {
            var _a;
            return __awaiter(this, void 0, void 0, function* () {
                (_a = this.evalcontext) === null || _a === void 0 ? void 0 : _a.setToReroll();
                if (this.expression) {
                    if (!this.evalcontext)
                        throw Error('evalcontext not set for rerollable!');
                    this.result = yield this.expression.evaluate(this.evalcontext);
                    const rerollableResult = this.result;
                    this.result = rerollableResult.result;
                    this.results = [this.result];
                }
                else
                    throw Error('Rerollable result cannot be rerolled, missing expression');
            });
        }
    }
    /**
     * A collection of TSExpression Results.
     */
    class TSExpressionResultCollection extends BaseTSExpressionResult {
        constructor() {
            super();
            this.results = [];
        }
        condense() {
            var _a, _b, _c, _d;
            const result = new TSExpressionResultCollection();
            for (let r of this.results) {
                r = r.condense();
                if (!r.isEmpty()) {
                    if (!r.isCollection() &&
                        !r.isRerollable() &&
                        !r.isNote() &&
                        !((_a = result._getLast()) === null || _a === void 0 ? void 0 : _a.isCollection()) &&
                        !((_b = result._getLast()) === null || _b === void 0 ? void 0 : _b.isRerollable()) &&
                        !((_c = result._getLast()) === null || _c === void 0 ? void 0 : _c.isNote())) {
                        let prev = (_d = result.pop()) === null || _d === void 0 ? void 0 : _d.asString();
                        prev = prev === undefined ? '' : prev;
                        result.addResult(new SingleTSExpressionResult(prev + r.asString()));
                    }
                    else
                        result.addResult(r);
                }
            }
            if (result.size() === 1)
                return result.results[0];
            return result;
        }
        isCollection() {
            return true;
        }
        isEmpty() {
            return this.results.length === 0;
        }
        asString() {
            let result = '';
            for (const r of this.results) {
                result += r.asString();
            }
            return result;
        }
        /**
         * Creates a new condensed Result collection from given inputs.
         * @param results to create collection from.
         * @returns condensed result collection.
         */
        static create(...results) {
            const result = new TSExpressionResultCollection();
            result.results = results;
            return result.condense();
        }
        /**
         * Iterates of all results with given callback function.
         * @param callbackFn for iteration.
         */
        forEach(callbackFn) {
            this.results.forEach(callbackFn);
        }
        /**
         * Returns size of collection.
         * @returns number size of this collection.
         */
        size() {
            return this.results.length;
        }
        /**
         * Returns last result in current collection.
         */
        _getLast() {
            const len = this.results.length;
            if (len > 0)
                return this.results[len - 1];
            else
                return undefined;
        }
        /**
         * Returns last result in current collection removing it from the collection.
         */
        pop() {
            return this.results.pop();
        }
        /**
         * Adds result to this collection.
         * @param result to add to this collection.
         */
        addResult(result) {
            this.results.push(result);
        }
    }

    /**
     * Inner Term for a dice roll, containing one or many dice rolls with possible to be chained by math expressions,
     * i.e. 3d6+2d4. The inner dice while not add Function name to term, but only the bare dice term.
     */
    class InnerDiceTerm extends BaseTSExpression {
        constructor(dice, sides) {
            super();
            this.dice = dice;
            this.sides = sides;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let total = 0;
                const concreteDices = yield this.evalTerm(this.dice, evalcontext);
                const concreteSides = yield this.evalTerm(this.sides, evalcontext);
                for (let i = 0; i < concreteDices; i++) {
                    const roll = evalcontext.roll(concreteSides);
                    total += roll;
                }
                return new SingleTSExpressionResult(total);
            });
        }
        evalTerm(term, evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const result = yield term.evaluate(evalcontext);
                // TODO log problem if (Number.isNaN(Number.parseFloat(result.asString())))
                return result.asInt();
            });
        }
        getExpression() {
            return `${this.dice.getExpression()}d${this.sides.getExpression()}`;
        }
    }

    /**
     * Represents an Integer number as Term.
     */
    class IntTerm extends BaseTSExpression {
        constructor(int) {
            super();
            this.int = int;
        }
        getExpression() {
            return `${this.int}`;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return new SingleTSExpressionResult(this.int);
            });
        }
    }

    /**
     * Collection of expressions that make up the result of a TSRange or the Before and After parts within a Group.
     */
    class TSExpressions extends BaseTSExpression {
        constructor(expression = undefined) {
            super();
            this.expressions = [];
            if (expression)
                this.expressions.push(expression);
        }
        /**
         * Gets text result for this expressions.
         * @param evalcontext the EvaluationContext to use.
         * @returns string resulting text, for evaluating all expressions contained.
         */
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const resultCollection = new TSExpressionResultCollection();
                for (const expression of this.expressions) {
                    const subResult = yield expression.evaluate(evalcontext);
                    resultCollection.addResult(subResult);
                }
                return resultCollection.condense();
            });
        }
        /**
         * Returns textual representation of the contained TSExpressions.
         * @returns string The combined representation of all contained expressions.
         */
        getExpression() {
            let result = '';
            for (const expression of this.expressions) {
                result += expression.getExpression();
            }
            return result;
        }
        /**
         * The number of expressions contained.
         * @returns number of expressions contained.
         */
        size() {
            return this.expressions.length;
        }
        /**
         * Adds given expression to end of collection.
         * @param expression to add to end of list.
         */
        push(expression) {
            this.expressions.push(expression);
        }
        /**
         * Unshifts given expression to beginning of collection.
         * @param expression to add to begining of list.
         */
        unshift(expression) {
            this.expressions.unshift(expression);
        }
    }

    class TSRange {
        constructor(lower, upper) {
            this.lower = lower;
            this.upper = upper;
            this.lockedOut = false;
            this.expressions = new TSExpressions();
        }
        /**
         * Checks if given integer is in this Range.
         * @param value integer to check if it lies between or equal to upper and lower.
         * @returns boolean true if number is in range, false if not.
         */
        covers(value) {
            return value >= this.lower && value <= this.upper;
        }
        /**
         * Integer defining the lower bound.
         * @returns number lower bound that belongs to this range.
         */
        getLower() {
            return this.lower;
        }
        /**
         * Integer defining the upper bound.
         * @returns number upper bound that belongs to this range.
         */
        getUpper() {
            return this.upper;
        }
        /**
         * Text result for this range.
         * @param evalcontext The EvaluationContext to use.
         * @returns strnig representing the evaluated expressions for this range.
         */
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                try {
                    return yield this.expressions.evaluate(evalcontext);
                }
                catch (error) {
                    throw Error(`Error in Range '${this.lower}-${this.upper}'=>'${this.getExpression()}':\n${error}`);
                }
            });
        }
        /**
         * Expressions making up this Range.
         * @returns string representation of contained expressions.
         */
        getExpression() {
            return this.expressions.getExpression();
        }
        /**
         * Adds given expression to ranges end.
         * @param expression to add to this range expressions end.
         */
        add(expression) {
            this.expressions.push(expression);
        }
        /**
         * Returns the underlying TSExpressions colleciton.
         * @returns TSExpressions collection for this Range.
         */
        getExpressions() {
            return this.expressions;
        }
        /**
         * Returns if result is blocked or has been taken already.
         * @returns true if result has been taken or locked out in a  non repeating group.
         */
        isTaken() {
            return this.lockedOut;
        }
        /**
         * Locks out this result as already been taken.
         */
        lockout() {
            this.lockedOut = true;
        }
        /**
         * Unlocks result, to be available again.
         */
        unlock() {
            this.lockedOut = false;
        }
    }

    /**
     * TSGroup is a Group within a Table. In Tablesmith it looks like:
     * :name
     * < before value, can be omitted
     * > after value, can be omitted
     * 1,Value
     * 2,other value
     * 3-5, other
     * 10, more
     * This groups are rolled upon and are the most important building blocks within a Table.
     */
    class TSGroup {
        constructor(name, rangeAsProbability, nonRepeating) {
            this.name = name;
            this.rangeAsProbabilty = rangeAsProbability;
            this.nonRepeating = nonRepeating;
            this.ranges = [];
            this.before = new TSExpressions();
            this.after = new TSExpressions();
        }
        /**
         * Returns this group's name.
         * @returns Group name, unique within a table.
         */
        getName() {
            return this.name;
        }
        /**
         * Returns array of all ranges within the group. The Ranges are sorted by value.
         * @returns Array containing all ranges of the group.
         */
        getRanges() {
            return this.ranges;
        }
        /**
         * Returns the TSExpressions setup as before for this group.
         * @returns The TSExpressions making up the before for each table result.
         */
        getBefore() {
            return this.before;
        }
        /**
         * Returns the TSExpressions setup as after for this group.
         * @returns The TSExpressions making up the after for each table result.
         */
        getAfter() {
            return this.after;
        }
        /**
         * Returns the last roll made on this group, or throws if not rolled and called.
         * @returns number that represents the LastRoll on this group.
         */
        getLastRoll(evalcontext) {
            return evalcontext.getLastRoll(this);
        }
        /**
         * Checks if this group does return any result only once 'non repeating' or many teams 'normal' or 'repeating'.
         * @returns true if group is non repeating false otherwise.
         */
        isNonRepeating() {
            return this.nonRepeating;
        }
        /**
         * Returns the minimum value of this Group, i.e. the lower bound for the first range.
         * @returns min value that is contained in the ranges.
         */
        getMinValue() {
            return this.firstRange().getLower();
        }
        /**
         * Returns the maximum value of this Group, i.e. the upper bound for the last range.
         * @returns max value that is contained in the ranges.
         */
        getMaxValue() {
            return this.lastRange().getUpper();
        }
        /**
         * Rolls on this group using the provided modifier and returns the result.
         * @param evalcontext EvaluationContext to use.
         * @param groupCallModifier to modify rolls with.
         */
        roll(evalcontext, groupCallModifier) {
            return __awaiter(this, void 0, void 0, function* () {
                let result = undefined;
                const roller = groupCallModifier.modify(this.rollTerm());
                for (let i = 0; result === undefined && i < this.ranges.length * 10; i++) {
                    const roll = yield roller.evaluate(evalcontext);
                    let range = this.rangeFor(roll.asInt());
                    if (this.isNonRepeating()) {
                        if (!range.isTaken())
                            range.lockout();
                        else
                            range = undefined;
                    }
                    if (range) {
                        result = yield this.result(evalcontext, roll.asInt());
                    }
                }
                // check if group is really maxed out or the 10*ranges sets have not found a match
                if (result == undefined) {
                    const range = this.ranges.find((range) => {
                        return !range.isTaken();
                    });
                    if (range) {
                        range.lockout();
                        result = yield this.result(evalcontext, range.getLower());
                    }
                }
                return result != undefined ? result : new SingleTSExpressionResult('{Non repeating Group maxed out!}');
            });
        }
        /**
         * Creates a Term that can be rolled upon in this table with current state of non Repeating ranges.
         * @returns Term for roll on this group.
         */
        rollTerm() {
            return new InnerDiceTerm(new IntTerm(1), new IntTerm(this.getMaxValue()));
        }
        /**
         * Returns text result for given roll including any defined before are afters in the group.
         * If result is below min range value returns first range, if above max returns
         * last ranges text.
         * @param evalcontext EvaluationContext to use.
         * @param rollResult The RollResult to lockup the groups text with.
         * @returns evaluated expression for Range donating result.
         */
        result(evalcontext, total) {
            return __awaiter(this, void 0, void 0, function* () {
                try {
                    const result = this.rangeFor(total);
                    evalcontext.setLastRoll(this, total);
                    const beforeValue = yield this.before.evaluate(evalcontext);
                    const resultValue = yield result.evaluate(evalcontext);
                    const afterValue = yield this.after.evaluate(evalcontext);
                    return TSExpressionResultCollection.create(beforeValue, resultValue, afterValue).condense();
                }
                catch (error) {
                    throw Error(`Error in Group '${this.name}'\n${error}`);
                }
            });
        }
        /**
         * Unlocks all locked ranges for a non repeating group, normally used to set up context for next evaluation.
         */
        reset() {
            // TODO add lockout Ranges to EvaluationContext
            if (this.isNonRepeating()) {
                this.ranges.forEach((range) => {
                    range.unlock();
                });
            }
        }
        /**
         * Returns count of ranges for this group.
         * @returns number count of ranges in this Group.
         */
        count() {
            return this.ranges.length;
        }
        /**
         * Unlocks range at given index, may be undefined.
         * @param index donating range to unlock.
         */
        unlock(index) {
            var _a;
            (_a = this.rangeFor(index)) === null || _a === void 0 ? void 0 : _a.unlock();
        }
        /**
         * Lockout range at given index, may be undefined.
         * @param index donating range to lockout.
         */
        lockout(index) {
            var _a;
            (_a = this.rangeFor(index)) === null || _a === void 0 ? void 0 : _a.lockout();
        }
        /**
         * Adds a new Range to Group starting after last range or with 1 if it is the first and going up to given value and
         * sets this Range up as current expressions to add to.
         * @param range the range to add to this group.
         * @returns the newly created range.
         */
        addRange(value) {
            const lower = this.lastRange() ? this.lastRange().upper + 1 : 1;
            const upper = this.rangeAsProbabilty ? lower + value - 1 : value;
            if (upper < lower)
                throw Error(`Cannot add range to Group '${this.name}' value '${value}' results in range that is smaller than last range!`);
            const range = new TSRange(lower, upper);
            this.ranges.push(range);
            return range;
        }
        /**
         * Gets range for total results smaller than first range give first range and results large than last range
         * give the last range.
         * @param total to get range for.
         * @returns Range for total.
         */
        rangeFor(total) {
            let result;
            if (total < 1) {
                result = this.firstRange();
            }
            else if (total > this.getMaxValue()) {
                result = this.lastRange();
            }
            else {
                for (const range of this.ranges) {
                    if (range.covers(total)) {
                        result = range;
                        break;
                    }
                }
            }
            if (!result)
                throw Error(`Group='${this.name}' could not get TSRange for value=${total}`);
            return result;
        }
        /**
         * Returns first Range of this group.
         * @returns the first range of this Group.
         */
        firstRange() {
            return this.ranges[0];
        }
        /**
         * Returns the last range of this group.
         * @returns the last Range of this group.
         */
        lastRange() {
            return this.ranges[this.ranges.length - 1];
        }
    }

    /**
     * Parameter for Tables, containing all relevant data.
     */
    class TableParameter {
        constructor(variable, defaultValue, prompt, multiList, options) {
            this.selectedMultiList = [];
            this.variable = variable;
            this.prompt = prompt;
            this.defaultValue = defaultValue;
            this.options = options.map((option, index) => {
                return { index: index + 1, value: option };
            });
            if (options.length == 0) {
                this.type = 0 /* TableParameterType.PROMPT */;
            }
            else if (multiList) {
                this.type = 2 /* TableParameterType.MULTI_LIST */;
                this._initSelectedMultiList();
                this.validateMultiListValue();
            }
            else {
                this.type = 1 /* TableParameterType.LIST */;
                this.validateListValue();
            }
        }
        validateListValue() {
            const defaultNumber = Number.parseInt(this.defaultValue);
            if (Number.isNaN(defaultNumber) || defaultNumber < 1 || defaultNumber > this.options.length)
                throw Error(`Default value '${this.defaultValue}' must be integer for list Parameter between 1 and ${this.options.length}`);
        }
        validateMultiListValue() {
            if (this.defaultValue.length != this.options.length)
                throw Error(`Default value '${this.defaultValue}' for multi-list Parameter must be binary of length '${this.options.length}'`);
            for (let i = 0; i < this.defaultValue.length; i++) {
                const num = Number.parseInt(this.defaultValue[i]);
                if (Number.isNaN(num) || num < 0 || num > 1)
                    throw Error(`Default value '${this.defaultValue}' for multi-list Parameter must be binary of length '${this.options.length}'`);
            }
        }
        /**
         * Sets default value for this parameter, checking validity.
         * @param value to set to.
         */
        setDefaultValue(value) {
            switch (this.type) {
                case 0 /* TableParameterType.PROMPT */:
                    if (typeof value != 'string')
                        throw Error(`Type must be string, not a '${typeof value}' cannot set value!`);
                    this.defaultValue = value;
                    break;
                case 1 /* TableParameterType.LIST */:
                    if (typeof value != 'string')
                        throw Error(`Type must be string, not a '${typeof value}' cannot set value!`);
                    this.defaultValue = value;
                    this.validateListValue();
                    break;
                case 2 /* TableParameterType.MULTI_LIST */:
                    if (typeof value == 'string')
                        throw Error(`Type must be string[], not a '${typeof value}' cannot set value!`);
                    let result = '';
                    for (let i = 0; i < this.options.length; i++) {
                        const isSelected = value.find((selected) => {
                            return selected == `${i + 1}`;
                        });
                        result += isSelected ? '1' : '0';
                    }
                    this.defaultValue = result;
                    this.selectedMultiList = value;
                    this.validateMultiListValue();
                    break;
                default:
                    throw Error(`Setting value for Type '${this.type}' not implemented!`);
            }
        }
        /**
         * Inits array of selected options in Multi List parameter from defaultValue.
         */
        _initSelectedMultiList() {
            const result = [];
            for (let i = 0; i < this.defaultValue.length; i++) {
                if (this.defaultValue[i] == '1')
                    result.push(`${i + 1}`);
            }
            this.selectedMultiList = result;
        }
        /**
         * Checks for type.
         * @returns true if is Prompt, false otherwise.
         */
        isPrompt() {
            return this.type == 0 /* TableParameterType.PROMPT */;
        }
        /**
         * Checks for type.
         * @returns true if is List, false otherwise.
         */
        isList() {
            return this.type == 1 /* TableParameterType.LIST */;
        }
        /**
         * Checks for type.
         * @returns true if is Multi-List, false otherwise.
         */
        isMultiList() {
            return this.type == 2 /* TableParameterType.MULTI_LIST */;
        }
    }
    /**
     * A single table or tablesmith file, tables can contain many groups to be rolled upon.
     */
    class TSTable {
        constructor(folder, name) {
            this.groups = [];
            this.folder = folder;
            this.name = name;
            this.variables = [];
            this.parameters = [];
        }
        /**
         * Returns table's name.
         * @returns name of the Table, normally the filename.
         */
        getName() {
            return this.name;
        }
        /**
         * Returns table's Groups.
         * @returns Array of all groups in table.
         */
        getGroups() {
            return this.groups;
        }
        /**
         * Searches for Group with given name and returns it.
         * @param name of group to search.
         * @returns Group for name or undefined if not contained.
         */
        groupForName(name) {
            return this.groups.find((group) => group.name === name);
        }
        /**
         * Declares a parameter for a variable.
         * @param parameter to add to this table.
         */
        declareParameter(parameter) {
            const variable = this.variables.find((variable) => {
                return variable.name == parameter.variable;
            });
            if (!variable)
                throw Error(`Missing variable declaration '${parameter.variable}' for parameter '${parameter}!'`);
            if (this.getParameter(parameter.variable))
                throw Error(`Parameter for variable '${parameter.variable}' already defined!`);
            this.parameters.push(parameter);
        }
        /**
         * Parameter for given variable name, may be null if not defined.
         * @param variable to retrieve Parameter for.
         * @returns Array of parameters defined for this table.
         */
        getParameter(variable) {
            return this.parameters.find((param) => {
                return param.variable == variable;
            });
        }
        /**
         * Parameters for the table.
         * @returns Array of parameters defined for this table.
         */
        getParameters() {
            return this.parameters;
        }
        /**
         * Sets parameters to given values for evaluation.
         * @param context the EvaluationContext to set parameters to.
         * @param params to set for evaluation.
         */
        setParametersForEvaluationByName(context, params) {
            for (const param of params) {
                context.assignVar(this.name, param.name, param.value);
            }
        }
        /**
         * Sets parameters to given values for evaluation by index.
         * @param context the EvaluationContext to set parameters to.
         * @param params to set for evaluation.
         */
        setParametersForEvaluationByIndex(context, params) {
            if (params.length > 0) {
                if (this.parameters.length != params.length)
                    throw Error(`Cannot set parameters by index, length do not match, needed=${this.parameters.length} got length=${params.length} values='${params.join(',')}'`);
                const clone = [...params].reverse();
                for (const parameter of this.parameters) {
                    const value = clone.pop();
                    if (value)
                        context.assignVar(this.name, parameter.variable, value);
                }
            }
        }
        /**
         * Declares a variale in this table with optional default value.
         * @param variablename to add to this table.
         * @param value default value to initialize the variable with.
         */
        declareVariable(variablename, value) {
            this.variables.push({ name: variablename, value: value });
        }
        /**
         * Adds empty Group with given name.
         * @param name of new group, must be unique or throws.
         * @param rangeAsProbabilty should range values added to the group by interpreted as probability values 'true' for yes.
         * @returns TSGroup the newly created and added group.
         * @param nonRepeating should results on this group be only be drawn once, in multiply evaluatios.
         */
        addGroup(name, rangeAsProbabilty, nonRepeating) {
            if (this.groupForName(name))
                throw Error(`Group name already defined got '${name}'`);
            const tsGroup = new TSGroup(name, rangeAsProbabilty, nonRepeating);
            this.groups.push(tsGroup);
            return tsGroup;
        }
        /**
         * Resets the evaluationcontext to be ready for a new evaluation of this table.
         */
        prepareEvaluationContext(context) {
            this.variables.forEach((tuple) => {
                context.assignVar(this.name, tuple.name, tuple.value);
            });
            this.groups.forEach((group) => {
                group.reset();
            });
        }
    }

    /**
     * Simple Text Expression as value of a Range in a Group or part of the value, i.e. prefix or suffix to a TermExpression.
     */
    class TSTextExpression extends BaseTSExpression {
        constructor(text) {
            super();
            this.text = text;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return new SingleTSExpressionResult(this.text);
            });
        }
        getExpression() {
            return this.text
                .replace(/%/g, '/%')
                .replace(/\[/g, '/[')
                .replace(/]/g, '/]')
                .replace(/{/g, '/{')
                .replace(/}/g, '/}');
        }
    }

    /**
     * Ternary if expression for TS-Function IIf ":" or If "/".
     */
    class TSIfExpression extends BaseTSExpression {
        constructor(functionName, booleanComparision, trueVal, falseVal) {
            super();
            this.functionName = functionName;
            this.booleanComparision = booleanComparision;
            this.trueVal = trueVal;
            this.falseVal = falseVal;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const boolResult = (yield this.booleanComparision.evaluate(evalcontext)).asString();
                const result = yield (boolResult == '1' ? this.trueVal.evaluate(evalcontext) : this.falseVal.evaluate(evalcontext));
                return result;
            });
        }
        getExpression() {
            const be = this.booleanComparision.getExpression(), et = this.trueVal.getExpression(), ef = this.falseVal.getExpression();
            return `{${this.functionName}~${be}?${et}${this.valueSeparator()}${ef}}`;
        }
        /**
         * Correct true false value separator for function name.
         */
        valueSeparator() {
            return this.functionName === 'If' ? '/' : ':';
        }
    }

    /**
     * TS Function for chaining boolean expressions "And" or "Or".
     */
    class TSLogicalExpression extends BaseTSExpression {
        constructor(functionName, comparisons) {
            super();
            this.functionName = functionName;
            this.comparisons = comparisons;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let result = '-1';
                const results = [];
                for (const comparison of this.comparisons) {
                    results.push((yield comparison.evaluate(evalcontext)).trim());
                }
                if (results.includes('-1')) {
                    result = '-1';
                }
                else if (this.functionName == 'Or') {
                    result = results.includes('1') ? '1' : '0';
                }
                else if (this.functionName == 'And') {
                    result = results.includes('0') ? '0' : '1';
                }
                else if (this.functionName == 'Xor') {
                    const numTrueValue = results.reduce((sum, current) => sum + Number.parseInt(current), 0);
                    result = numTrueValue == 1 ? '1' : '0';
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const expressions = this.comparisons.reduce((all, cur) => (all.length > 0 ? all + ',' + cur.getExpression() : cur.getExpression()), '');
            return `{${this.functionName}~${expressions}}`;
        }
    }

    /**
     * A simple boolean comparison between to TSExpressions, based on TS comparision operators.
     */
    class BooleanComparison extends BaseTSExpression {
        constructor(ifExpression1, operator, ifExpression2) {
            super();
            this.ifExpression1 = ifExpression1;
            this.operator = operator;
            this.ifExpression2 = ifExpression2;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let boolResult;
                try {
                    const e1 = (yield this.ifExpression1.evaluate(evalcontext)).trim(), e2 = (yield this.ifExpression2.evaluate(evalcontext)).trim();
                    switch (this.operator) {
                        case '=':
                            boolResult = e1 == e2;
                            break;
                        case '!=':
                            boolResult = e1 != e2;
                            break;
                        case '<':
                            boolResult = int(e1) < int(e2);
                            break;
                        case '>':
                            boolResult = int(e1) > int(e2);
                            break;
                        case '<=':
                            boolResult = int(e1) <= int(e2);
                            break;
                        case '>=':
                            boolResult = int(e1) >= int(e2);
                            break;
                        default:
                            return new SingleTSExpressionResult('-1'); // error should throw
                    }
                    return new SingleTSExpressionResult(boolResult ? '1' : '0');
                }
                catch (error) {
                    return new SingleTSExpressionResult('-1');
                }
            });
        }
        getExpression() {
            const e1 = this.ifExpression1.getExpression(), e2 = this.ifExpression2.getExpression();
            return `${e1}${this.operator}${e2}`;
        }
    }
    function int(val) {
        const int = Number.parseInt(val);
        if (Number.isNaN(int))
            throw Error(`Could not convert '${val}' to integer for If comparison!`);
        return int;
    }

    /**
     * While expression to loop while a condition is true or a value is not "0".
     */
    class TSWhileExpression extends BaseTSExpression {
        constructor(checkExpression, block) {
            super();
            this.checkExpression = checkExpression;
            this.block = block;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let result = '';
                let checkResult = yield this.checkExpression.evaluate(evalcontext);
                let counter = 0;
                while (checkResult.asString() != '0') {
                    result += (yield this.block.evaluate(evalcontext)).asString();
                    checkResult = yield this.checkExpression.evaluate(evalcontext);
                    counter += 1;
                    if (counter > 1000)
                        throw Error(`TSWhileExpression.evaluate() looped 1000 times, aborting: ${this.getExpression()}`);
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const be = this.checkExpression.getExpression(), block = this.block.getExpression();
            return `{While~${be},${block}}`;
        }
    }

    /**
     * Loop expression for iterating given number of times over a block.
     */
    class TSLoopExpression extends BaseTSExpression {
        constructor(counterExpression, block) {
            super();
            this.counterExpression = counterExpression;
            this.block = block;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let result = '';
                const maxValue = (yield this.counterExpression.evaluate(evalcontext)).asInt();
                for (let i = 0; i < maxValue; i++) {
                    result += (yield this.block.evaluate(evalcontext)).asString();
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const counter = this.counterExpression.getExpression(), block = this.block.getExpression();
            return `{Loop~${counter},${block}}`;
        }
    }

    /**
     * Select expression for selecting value from given tuples or return a default value.
     */
    class TSSelectExpression extends BaseTSExpression {
        constructor(selector, selectTuples, defaultValue) {
            super();
            this.selector = selector;
            this.defaultValue = defaultValue;
            this.selectTuples = selectTuples;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const selectorValue = (yield this.selector.evaluate(evalcontext)).asString().trim();
                let result;
                for (const tuple of this.selectTuples) {
                    if ((yield tuple.key.evaluate(evalcontext)).asString().trim() == selectorValue)
                        result = (yield tuple.value.evaluate(evalcontext)).asString();
                }
                return new SingleTSExpressionResult(result ? result : (yield this.defaultValue.evaluate(evalcontext)).asString());
            });
        }
        getExpression() {
            let expression = `{Select~${this.selector.getExpression()}`;
            for (const tuple of this.selectTuples) {
                expression += `,${tuple.key.getExpression()},${tuple.value.getExpression()}`;
            }
            const defaultExpression = this.defaultValue.getExpression();
            if (defaultExpression.length > 0)
                expression += `,${defaultExpression}`;
            return expression + '}';
        }
    }

    /**
     * Holds a single Tuple of a Key value pair for Select.
     */
    class SelectTuple {
        constructor(key, value) {
            this.key = key;
            this.value = value;
        }
    }

    /**
     * Math Abs function on contaned expression.
     */
    class TSMathAbsExpression extends BaseTSExpression {
        constructor(param) {
            super();
            this.param = param;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.param.evaluate(evalcontext)).asNumber();
                return new SingleTSExpressionResult(Math.abs(value));
            });
        }
        getExpression() {
            return `{Abs~${this.param.getExpression()}}`;
        }
    }

    /**
     * Math Ceil function on contaned expression.
     */
    class TSMathCeilExpression extends BaseTSExpression {
        constructor(param) {
            super();
            this.param = param;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.param.evaluate(evalcontext)).asNumber();
                return new SingleTSExpressionResult(Math.ceil(value));
            });
        }
        getExpression() {
            return `{Ceil~${this.param.getExpression()}}`;
        }
    }

    /**
     * Math Ceil function on contaned expression.
     */
    class TSMathFloorExpression extends BaseTSExpression {
        constructor(param) {
            super();
            this.param = param;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.param.evaluate(evalcontext)).asNumber();
                return new SingleTSExpressionResult(Math.floor(value));
            });
        }
        getExpression() {
            return `{Floor~${this.param.getExpression()}}`;
        }
    }

    /**
     * Math Round function on contaned expression.
     */
    class TSMathRoundExpression extends BaseTSExpression {
        constructor(param, decimalPlaces) {
            super();
            this.param = param;
            this.decimalPlaces = decimalPlaces;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.param.evaluate(evalcontext)).asNumber();
                const decimalPlacesString = (yield this.decimalPlaces.evaluate(evalcontext)).asString();
                const decimalPlaces = Number.parseInt(decimalPlacesString);
                return new SingleTSExpressionResult(value.toFixed(decimalPlaces));
            });
        }
        getExpression() {
            return `{Round~${this.decimalPlaces.getExpression()},${this.param.getExpression()}}`;
        }
    }

    /**
     * Math Trunc function on contained expression, drops all decimal places.
     */
    class TSMathTruncExpression extends BaseTSExpression {
        constructor(param) {
            super();
            this.param = param;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const valueString = (yield this.param.evaluate(evalcontext)).asString();
                const value = Number.parseInt(valueString);
                if (Number.isNaN(value))
                    throw Error(`Could not get Trunc for non number value '${valueString}'!`);
                return new SingleTSExpressionResult(value);
            });
        }
        getExpression() {
            return `{Trunc~${this.param.getExpression()}}`;
        }
    }

    /**
     * Math min function to get smaller of the two values.
     */
    class TSMathMinExpression extends BaseTSExpression {
        constructor(values) {
            super();
            this.values = values;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const nums = yield Promise.all(this.values.map((value) => __awaiter(this, void 0, void 0, function* () { return (yield value.evaluate(evalcontext)).asNumber(); })));
                return new SingleTSExpressionResult(Math.min(...nums));
            });
        }
        getExpression() {
            const expressions = this.values.reduce((all, cur) => (all.length > 0 ? all + ',' + cur.getExpression() : cur.getExpression()), '');
            return `{Min~${expressions}}`;
        }
    }

    /**
     * Math max function to get bigger of the two values.
     */
    class TSMathMaxExpression extends BaseTSExpression {
        constructor(values) {
            super();
            this.values = values;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const nums = yield Promise.all(this.values.map((value) => __awaiter(this, void 0, void 0, function* () { return (yield value.evaluate(evalcontext)).asNumber(); })));
                return new SingleTSExpressionResult(Math.max(...nums));
            });
        }
        getExpression() {
            const expressions = this.values.reduce((all, cur) => (all.length > 0 ? all + ',' + cur.getExpression() : cur.getExpression()), '');
            return `{Max~${expressions}}`;
        }
    }

    /**
     * Math power function.
     */
    class TSMathPowerExpression extends BaseTSExpression {
        constructor(param1, param2) {
            super();
            this.param1 = param1;
            this.param2 = param2;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value1 = (yield this.param1.evaluate(evalcontext)).asNumber();
                const value2 = (yield this.param2.evaluate(evalcontext)).asNumber();
                return new SingleTSExpressionResult(Math.pow(value1, value2));
            });
        }
        getExpression() {
            return `{Power~${this.param1.getExpression()}^${this.param2.getExpression()}}`;
        }
    }

    /**
     * Math mod function to get remainder of division.
     */
    class TSMathModExpression extends BaseTSExpression {
        constructor(param1, param2) {
            super();
            this.param1 = param1;
            this.param2 = param2;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value1 = (yield this.param1.evaluate(evalcontext)).asNumber();
                const value2 = (yield this.param2.evaluate(evalcontext)).asNumber();
                return new SingleTSExpressionResult(value1 % value2);
            });
        }
        getExpression() {
            return `{Mod~${this.param1.getExpression()},${this.param2.getExpression()}}`;
        }
    }

    /**
     * Math Sqrt on given value.
     */
    class TSMathSqrtExpression extends BaseTSExpression {
        constructor(param) {
            super();
            this.param = param;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = yield this.param.evaluate(evalcontext);
                return new SingleTSExpressionResult(Math.sqrt(value.asNumber()));
            });
        }
        getExpression() {
            return `{Sqrt~${this.param.getExpression()}}`;
        }
    }

    /**
     * TS Function for IsNumber check.
     */
    class TSIsNumberExpression extends BaseTSExpression {
        constructor(expression) {
            super();
            this.expression = expression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.expression.evaluate(evalcontext)).asString();
                const result = !Number.isNaN(Number.parseFloat(value)) || !Number.isNaN(Number.parseInt(value)) ? 1 : 0;
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            return `{IsNumber~${this.expression.getExpression()}}`;
        }
    }

    /**
     * The collection of all loaded tables that is used to retrieve instances or load them.
     */
    class TSTables {
        constructor() {
            this.folders = [];
            this.tables = [];
        }
        /**
         * Resets to instance without parsed tables, normally only needed for testing purpose.
         */
        reset() {
            this.tables = [];
        }
        /**
         * Adds table to this collection, removes existing instance for same name case insensitive.
         * @param table to add.
         */
        addTable(table) {
            this.deleteForName(table.name);
            this.tables.push(table);
            this.tables.sort((a, b) => a.name.localeCompare(b.name));
            this.addFolder(table.folder);
        }
        /**
         * Deletes table for name ignoring case, if it exists.
         * @param name of table to delete.
         */
        deleteForName(name) {
            const existingIndex = this.tables.findIndex((table) => {
                table.name.toLowerCase() === name.toLowerCase();
            });
            if (existingIndex >= 0)
                this.tables.splice(existingIndex, 1);
        }
        /**
         * Adds folder ensuring order and not duplicates.
         * @param folder to add to collection of folders.
         */
        addFolder(folder) {
            if (!this.folders.includes(folder)) {
                this.folders.push(folder);
                this.folders.sort((a, b) => a.localeCompare(b));
            }
        }
        /**
         * Searches table with given name and returns it, ignoring case.
         * @param name of table to retrieve, ignoring case.
         * @returns Table for name or undefined if no table was found.
         */
        tableForName(name) {
            if (name === undefined)
                return undefined;
            name = name.toLowerCase();
            return this.tables.find((current) => current.getName().toLowerCase() === name);
        }
        /**
         * Searches all tables for given folder and returns them.
         * @param folder to get tables for.
         * @returns Table for name or undefined if no table was found.
         */
        tablesForFolder(folder) {
            const name = typeof folder == 'string' ? folder : folder.name;
            return this.tables.filter((current) => current.folder === name);
        }
        /**
         * Returns the tables array object.
         * @returns Array of underlying tables.
         */
        getTSTables() {
            return this.tables;
        }
        /**
         * Returns lat table wit biggest index.
         * @returns The last table added this instande.
         */
        getLastTSTable() {
            return this.tables[this.tables.length - 1];
        }
        /**
         * Resets the EvaluationContext back for all contained tables to ensure that no Groups have locked
         * entries and to set back variables in tables to their default declaration.
         * @param context the EvaluationContext to prepare.
         */
        prepareEvaluationContext(context) {
            this.tables.forEach((table) => {
                table.prepareEvaluationContext(context);
            });
        }
    }
    /**
     * The singleton collection of all tables.
     */
    const tstables = new TSTables();

    /**
     * Simple Text Expression as value of a Range in a Group or part of the value, i.e. prefix or suffix to a TermExpression.
     */
    class TSGroupLockExpression extends BaseTSExpression {
        constructor(functionname, tablename, groupExpression, parameters) {
            super();
            this.functionname = functionname;
            this.tablename = tablename;
            this.groupExpression = groupExpression;
            this.parameters = parameters;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const table = tstables.tableForName(this.tablename);
                const groupname = (yield this.groupExpression.evaluate(evalcontext)).trim();
                const group = table === null || table === void 0 ? void 0 : table.groupForName(groupname);
                if (!group)
                    throw Error(`Cannot ${this.functionname} group '${groupname}' in table '${this.tablename}', not defined!`);
                let params = '';
                for (const param of this.parameters) {
                    if (params.length > 0)
                        params += ',';
                    const paramValue = yield param.evaluate(evalcontext);
                    params += paramValue.asString();
                }
                for (const range of params.split(',')) {
                    const splitted = range.trim().split('-');
                    if (splitted.length > 1) {
                        let start = Number.parseInt(splitted[0]);
                        const end = Number.parseInt(splitted[1]);
                        if (Number.isNaN(start) || Number.isNaN(end))
                            throw Error(`Cannot ${this.functionname} for group '${groupname}' range is no number '${range}', not defined!`);
                        while (start <= end) {
                            this.changeLockState(group, start);
                            start += 1;
                        }
                    }
                    else {
                        this.changeLockState(group, splitted[0]);
                    }
                }
                return new SingleTSExpressionResult('');
            });
        }
        changeLockState(group, value) {
            const index = Number.parseInt(`${value}`);
            switch (this.functionname) {
                case 'Unlock':
                    group.unlock(index);
                    break;
                case 'Lockout':
                    group.lockout(index);
                    break;
                default:
                    throw Error(`Cannot Change lock state for functionname '${this.functionname}'`);
            }
        }
        getExpression() {
            const gne = this.groupExpression.getExpression();
            let parameters = '';
            for (const param of this.parameters) {
                const paramValue = param.getExpression();
                parameters += `,${paramValue}`;
            }
            return `{${this.functionname}~${gne}${parameters}}`;
        }
    }

    /**
     * Expression to give Count in a group.
     */
    class TSGroupCountExpression extends BaseTSExpression {
        constructor(tablename, groupExpression) {
            super();
            this.tablename = tablename;
            this.groupExpression = groupExpression;
        }
        evaluate(evalcontext) {
            var _a;
            return __awaiter(this, void 0, void 0, function* () {
                const groupname = (yield this.groupExpression.evaluate(evalcontext)).trim();
                const group = (_a = tstables.tableForName(this.tablename)) === null || _a === void 0 ? void 0 : _a.groupForName(groupname);
                if (!group)
                    throw Error(`Cannot Count group '${groupname}' in table '${groupname}', not defined!`);
                return new SingleTSExpressionResult(group.count());
            });
        }
        getExpression() {
            return `{Count~${this.groupExpression.getExpression()}}`;
        }
    }

    var TYPE;
    (function (TYPE) {
        TYPE["variable"] = "!";
        TYPE["group"] = ".";
    })(TYPE || (TYPE = {}));
    class CallSplitter {
        constructor(type) {
            this.type = type;
        }
        static forVariable() {
            return new CallSplitter(TYPE.variable);
        }
        static forGroup() {
            return new CallSplitter(TYPE.group);
        }
        split(evalcontext, input) {
            const tableGroup = input.trim().split(this.type);
            const result = { tablename: '', variablename: '' };
            switch (tableGroup.length) {
                case 1:
                    result.tablename = evalcontext.getCurrentCallTablename();
                    result.variablename = tableGroup[0];
                    break;
                case 2:
                    result.tablename = tableGroup[0];
                    result.variablename = tableGroup[1];
                    break;
                default:
                    throw Error(`Could not get variable expression did not result in ([tablename].)?[varname] but '${input}'`);
            }
            return result;
        }
    }

    /**
     * Resets a non repeating Group.
     */
    class TSGroupResetExpression extends BaseTSExpression {
        constructor(tablename, tableAndGroupExpression) {
            super();
            this.tablename = tablename;
            this.tableAndGroupExpression = tableAndGroupExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const tableAndGroup = yield this.tableAndGroupExpression.evaluate(evalcontext);
                const splitted = CallSplitter.forGroup().split(evalcontext, tableAndGroup.asString());
                const tsTable = tstables.tableForName(splitted.tablename);
                if (!tsTable)
                    throw Error(`Table '${splitted.tablename}' is not defined, cannot reset '${tableAndGroup}'`);
                const tsGroup = tsTable.groupForName(splitted.variablename);
                if (!tsGroup)
                    throw Error(`Group '${splitted.variablename}' is not defined, cannot reset '${tableAndGroup}'`);
                tsGroup.reset();
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            return `{Reset~${this.tableAndGroupExpression.getExpression()}}`;
        }
    }

    /**
     * A stacked function is a TS Function that has been started, i.e. {NAME~....}.
     * It stacks the expressions that are contained within as parameters.
     */
    class StackItem {
        constructor(expressions, type, name = '') {
            this.rerollable = false;
            this.type = type;
            this.name = name;
            this.strings = [];
            this.expressionsStack = [];
            this.mathSumOperators = [];
            this.mathMultOperators = [];
            this.expressionsStack.push(expressions);
        }
        /**
         * Stacks a new TSExpressions list to add to.
         */
        stack() {
            this.expressionsStack.push(new TSExpressions());
        }
        /**
         * Stacks a new TSExpressions list to given index.
         */
        stackAt(index) {
            if (index > this.expressionsStack.length)
                throw Error(`Cannot stackAt index '${index}' out of bounds!`);
            this.expressionsStack.splice(index, 0, new TSExpressions());
        }
        /**
         * Unshifts a new TSExpressions list at beginning
         */
        unshift() {
            this.expressionsStack.unshift(new TSExpressions());
        }
        /**
         * Stacks a string value.
         * @param value to stack.
         */
        stackString(value) {
            this.strings.push(value);
        }
        /**
         * Stacks low binding operator like +, -.
         * @param operator to stack.
         */
        stackMathSumOperator(operator) {
            this.mathSumOperators.push(operator);
        }
        /**
         * Stacks high binding operator like *, /
         * @param operator to stack.
         */
        stackMathMultOperator(operator) {
            this.mathMultOperators.push(operator);
        }
        /**
         * Shifts a math sum operator from list, bottom of stack and returns it.
         * @returns first operator in list.
         */
        shiftMathSumOperator() {
            const result = this.mathSumOperators.shift();
            if (result == undefined)
                throw Error('Could not shift math sum operator, stack is empty!');
            return result;
        }
        /**
         * Shifts a math mult operator from list, bottom of stack and returns it.
         * @returns first operator in list.
         */
        shiftMathMultOperator() {
            const result = this.mathMultOperators.shift();
            if (result == undefined)
                throw Error('Could not shift math mult operator, stack is empty!');
            return result;
        }
        /**
         * Checks if this StackItem is empty.
         * @returns true if empty, containing no data, false if any data contained.
         */
        isEmpty() {
            const stackEmpty = this.stackSize() == 0;
            const stringsEmpty = this.strings.length == 0;
            return stackEmpty && stringsEmpty;
        }
        /**
         * Returns size of expresions.
         * @returns Size of TSExpressions in stack.
         */
        stackSize() {
            return this.expressionsStack.length;
        }
        /**
         * Gives numbe of stacked Strings.
         * @returns number of stacked strings.
         */
        stringSize() {
            return this.strings.length;
        }
        /**
         * Gives number of stacked Sum Operators.
         * @returns number of stacked operators.
         */
        mathSumSize() {
            return this.mathSumOperators.length;
        }
        /**
         * Gives number of stacked Mult Operators.
         * @returns number of stacked operators.
         */
        mathMultSize() {
            return this.mathMultOperators.length;
        }
        /**
         * String summary of this stack item.
         * @returns Summary of this Stack Item.
         */
        summary() {
            const stringRep = this.strings.join(',');
            let expressionsRep = '';
            this.expressionsStack.forEach((expr) => {
                if (expressionsRep.length > 0)
                    expressionsRep += ',';
                expressionsRep += expr.getExpression();
            });
            return `Type=${this.type}, name=${this.name}, strings=${stringRep}, expressionsStack=${expressionsRep}`;
        }
        /**
         * Pushs given expression to TSExpressions on top of stack.
         * @param expression to add.
         */
        pushExpressionToLast(expression) {
            this.peekExpressions().push(expression);
        }
        /**
         * Pushs given expression to TSExpressions at given index of stack.
         * @param index of stack item to push Expression to.
         * @param expression to add.
         */
        pushExpressionTo(index, expression) {
            if (index > this.expressionsStack.length)
                throw Error(`Could not push to index '${index}', length '${this.expressionsStack.length}'`);
            this.expressionsStack[index].push(expression);
        }
        /**
         * Pushs all included expressions to this TSEspressions.
         * @param expressions to pop and add to this stack.
         */
        pushExpressionsToLast(expressions) {
            let expression;
            while ((expression = expressions.expressions.pop())) {
                this.peekExpressions().push(expression);
            }
        }
        /**
         * Returns TSExpressions at start of list (at bottom of stack).
         * @returns TSExpressions at start of list.
         */
        firstExpressions() {
            if (this.expressionsStack.length == 0)
                throw Error('Cannot get firstExpressions stack is empty!');
            return this.expressionsStack[0];
        }
        /**
         * Returns TSExpressions on top of stack, without removing it.
         * @returns TSExpressions on top of stack.
         */
        peekExpressions() {
            if (this.expressionsStack.length == 0)
                throw Error('Cannot peekExpressions stack is empty!');
            return this.expressionsStack[this.expressionsStack.length - 1];
        }
        /**
         * Pops expressions from top of stack and returns it, throws if stack is empty.
         * @returns TSExpressions on top of stack.
         */
        popExpressions() {
            const result = this.expressionsStack.pop();
            if (result == undefined)
                throw Error('Could not pop expressions, stack is empty!');
            return result;
        }
        /**
         * Pops expressions at given index, throws if stack out of bounds.
         * @param index to pull.
         * @returns TSExpressions at index.
         */
        pullExpressionsAt(index) {
            if (this.expressionsStack.length <= index)
                throw Error(`Could not pull at index '${index}', length '${this.expressionsStack.length}'`);
            const result = this.expressionsStack.splice(index, 1);
            return result[0];
        }
        /**
         * Adds given expression to top of stack.
         * @param expression to add to Expressions on top of stack.
         */
        addString(value) {
            this.strings.push(value);
        }
        /**
         * Returns string on top of stack, without removing it.
         * @returns TSExpressions on top of stack.
         */
        peekString() {
            return this.strings[this.strings.length - 1];
        }
        /**
         * Pops string from top of stack and returns it, throws if stack is empty.
         * @returns string on top of stack.
         */
        popString() {
            const result = this.strings.pop();
            if (result == undefined)
                throw Error('Could not pop string, stack is empty!');
            return result;
        }
    }

    /** STACK_TYPE describes what a stack represents. */
    var STACK_TYPE;
    (function (STACK_TYPE) {
        STACK_TYPE[STACK_TYPE["RANGE"] = 0] = "RANGE";
        STACK_TYPE[STACK_TYPE["GROUP_CALL"] = 1] = "GROUP_CALL";
        STACK_TYPE[STACK_TYPE["FUNCTION"] = 2] = "FUNCTION";
        STACK_TYPE[STACK_TYPE["MATH_BRACKET"] = 3] = "MATH_BRACKET";
        STACK_TYPE[STACK_TYPE["MATH_MULT"] = 4] = "MATH_MULT";
        STACK_TYPE[STACK_TYPE["VARIABLE_GET"] = 5] = "VARIABLE_GET";
        STACK_TYPE[STACK_TYPE["VARIABLE_SET"] = 6] = "VARIABLE_SET";
    })(STACK_TYPE || (STACK_TYPE = {}));
    var STACK_TYPE$1 = STACK_TYPE;

    /**
     * The ParserStack holds the current state to add expressions to. It is stacks contexts for nested
     * expressions as needed to group the parsed Expressions into their intended tree / hierachy.
     * Provides functionality to addExpressions and manage the stack.
     */
    class Stack {
        constructor() {
            this.stacked = [];
        }
        /**
         * Adds the current expression to the current list of expressions.
         * @param expression to add.
         */
        pushExpressionToLast(expression) {
            this.peek().pushExpressionToLast(expression);
        }
        /**
         * Starts a new Range, before or after in Group.
         * @param expressions to use as start for new ranges expression stack.
         */
        startGroupLine(expressions) {
            if (this.stacked.length > 0 && this.peek().stackSize() > 1)
                throw Error('Stack is not empty, cannot start a new Range!');
            this.stacked.pop(); // remove last range, if exists
            const rangeStack = new StackItem(expressions, STACK_TYPE$1.RANGE);
            this.stacked.push(rangeStack);
        }
        /**
         * Starts a new Group Call Expression.
         * @param rerollable boolean indicating if call is rerollable or not.
         */
        startGroupCall(rerollable) {
            if (this.stacked.length == 0)
                throw Error(`Stack is empty, cannot start new Group Call!`);
            const stack = new StackItem(new TSExpressions(), STACK_TYPE$1.GROUP_CALL);
            stack.rerollable = rerollable;
            this.stacked.push(stack);
        }
        /**
         * Stacks low binding operator like +, -.
         * @param operator to stack.
         */
        stackMathSumOperator(operator) {
            this.peek().stackMathSumOperator(operator);
        }
        /**
         * Stacks high binding operator like *, /
         * @param operator to stack.
         */
        stackMathMultOperator(operator) {
            this.peek().stackMathMultOperator(operator);
        }
        /**
         * Starts a new Variable get or set Expression.
         */
        startVariable(type) {
            if (this.stacked.length == 0)
                throw Error(`Stack is empty, cannot start new variable assignment!`);
            const stackType = type == 'set' ? STACK_TYPE$1.VARIABLE_SET : STACK_TYPE$1.VARIABLE_GET;
            const rangeStack = new StackItem(new TSExpressions(), stackType);
            this.stacked.push(rangeStack);
        }
        /**
         * Starts a new Function Expression.
         */
        startFunction(name) {
            if (this.stacked.length == 0)
                throw Error(`Stack is empty, cannot start new function '${name}'!`);
            const functionStack = new StackItem(new TSExpressions(), STACK_TYPE$1.FUNCTION, name);
            this.stacked.push(functionStack);
        }
        /**
         * Starts a new Math bracket.
         */
        startBracket() {
            if (this.stacked.length == 0)
                throw Error(`Stack is empty, cannot start bracket!`);
            const bracketStack = new StackItem(new TSExpressions(), STACK_TYPE$1.MATH_BRACKET);
            this.stacked.push(bracketStack);
        }
        /**
         * Stacks a new parameter for current StackItem.
         */
        stackParameter() {
            this.peek().stack();
        }
        /**
         * Stacks a string value in current StackItem.
         * @param value to stack to strings.
         */
        stackString(value) {
            this.peek().stackString(value);
        }
        pop() {
            const result = this.stacked.pop();
            if (!result)
                throw Error('Could not pop from stack, nothing stacked!');
            return result;
        }
        /**
         * Peeks into Stack without removing item, throws if stack is empty.
         * @returns Top item from stack.
         */
        peek() {
            if (this.stacked.length == 0)
                throw Error('Cannot peek into stack, stack is empty!');
            return this.stacked[this.stacked.length - 1];
        }
    }

    /**
     * Simple Text Expression as value of a Range in a Group or part of the value, i.e. prefix or suffix to a TermExpression.
     */
    class TSLastRollExpression extends BaseTSExpression {
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.group)
                    throw Error(`Group not set, cannot evaluate LastRoll}`);
                const result = this.group.getLastRoll(evalcontext);
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            return `{LastRoll~}`;
        }
        setGroup(group) {
            this.group = group;
        }
    }

    /**
     * Expression to give back range value from group.
     */
    class TSGroupRangeValueExpression extends BaseTSExpression {
        constructor(functionname, tablename, groupExpression, rangeExpression) {
            super();
            this.functionname = functionname;
            this.tablename = tablename;
            this.groupExpression = groupExpression;
            this.rangeExpression = rangeExpression;
        }
        evaluate(evalcontext) {
            var _a;
            return __awaiter(this, void 0, void 0, function* () {
                const groupname = (yield this.groupExpression.evaluate(evalcontext)).trim();
                const group = (_a = tstables.tableForName(this.tablename)) === null || _a === void 0 ? void 0 : _a.groupForName(groupname);
                if (!group)
                    throw Error(`Cannot Count group '${groupname}' in table '${groupname}', not defined!`);
                const rangeIndex = (yield this.rangeExpression.evaluate(evalcontext)).asInt();
                if (rangeIndex <= 0 || group.getRanges().length < rangeIndex)
                    throw Error(`Index for '${this.functionname}' out of bounds='${rangeIndex}'`);
                let result;
                switch (this.functionname) {
                    case 'MinVal':
                        result = group.getRanges()[rangeIndex - 1].getLower();
                        break;
                    case 'MaxVal':
                        result = group.getRanges()[rangeIndex - 1].getUpper();
                        break;
                    default:
                        throw Error(`Functionname='${this.functionname}' is unknown for Min/MaxVal`);
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            return `{${this.functionname}~${this.groupExpression.getExpression()},${this.rangeExpression.getExpression()}}`;
        }
    }

    /**
     * Class representing a variable Set expression.
     */
    class TSVariableSetExpression extends BaseTSExpression {
        constructor(varNameExpression, type, valueExpression) {
            super();
            this.varNameExpression = varNameExpression;
            this.type = type;
            this.valueExpression = valueExpression;
            this.call = { tablename: '', variablename: '' };
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const evaluated = yield this.varNameExpression.evaluate(evalcontext);
                this.call = CallSplitter.forVariable().split(evalcontext, evaluated.asString());
                const value = yield this.valueExpression.evaluate(evalcontext);
                const currentValue = evalcontext.getVar(this.call.tablename, this.call.variablename);
                switch (this.type) {
                    case '=':
                        this.evaluateSet(evalcontext, currentValue, value);
                        break;
                    case '+':
                        this.evaluatePlus(evalcontext, currentValue, value);
                        break;
                    case '-':
                        this.evaluateMinus(evalcontext, currentValue, value);
                        break;
                    case '*':
                        this.evaluateMult(evalcontext, currentValue, value);
                        break;
                    case '/':
                        this.evaluateDiv(evalcontext, currentValue, value);
                        break;
                    case '\\':
                        this.evaluateDivRound(evalcontext, currentValue, value);
                        break;
                    case '&':
                        this.evaluateAppendText(evalcontext, currentValue, value);
                        break;
                    case '<':
                        this.evaluateMinimumBoundary(evalcontext, currentValue, value);
                        break;
                    case '>':
                        this.evaluateMaximumBoundary(evalcontext, currentValue, value);
                        break;
                    default:
                        throw Error(`Unknown Type '${this.type}' cannot set variable '${this.getExpression()}'`);
                }
                return new SingleTSExpressionResult('');
            });
        }
        evaluateSet(evalcontext, currentValue, value) {
            const num = Number.parseFloat(value.asString());
            this.assign(evalcontext, Number.isNaN(num) ? value.asString() : num);
        }
        evaluatePlus(evalcontext, currentValue, value) {
            this.assign(evalcontext, Number.parseFloat(`${currentValue}`) + value.asNumber());
        }
        evaluateMinus(evalcontext, currentValue, value) {
            this.assign(evalcontext, Number.parseFloat(`${currentValue}`) - value.asNumber());
        }
        evaluateMult(evalcontext, currentValue, value) {
            this.assign(evalcontext, Number.parseFloat(`${currentValue}`) * value.asNumber());
        }
        evaluateDiv(evalcontext, currentValue, value) {
            this.assign(evalcontext, Number.parseFloat(`${currentValue}`) / value.asNumber());
        }
        evaluateDivRound(evalcontext, currentValue, value) {
            this.assign(evalcontext, Math.round(Number.parseFloat(`${currentValue}`) / value.asNumber()));
        }
        evaluateMinimumBoundary(evalcontext, currentValue, value) {
            const currentInt = Number.parseFloat(`${currentValue}`);
            const newInt = Number.parseFloat(value.asString());
            if (Number.isNaN(currentInt) || currentInt < newInt)
                this.assign(evalcontext, newInt);
        }
        evaluateMaximumBoundary(evalcontext, currentValue, value) {
            const currentInt = Number.parseFloat(`${currentValue}`);
            const newInt = value.asNumber();
            if (Number.isNaN(currentInt) || currentInt > newInt)
                this.assign(evalcontext, newInt);
        }
        evaluateAppendText(evalcontext, currentValue, value) {
            const valueString = value.asString();
            const result = currentValue ? `${currentValue}${valueString}` : `${valueString}`;
            this.assign(evalcontext, result);
        }
        assign(evalcontext, value) {
            evalcontext.assignVar(this.call.tablename, this.call.variablename, value);
        }
        getExpression() {
            return `|${this.varNameExpression.getExpression()}${this.type}${this.valueExpression.getExpression()}|`;
        }
    }

    /**
     * Class representing variable Get returning the value of the variable from table.
     * The variable can be referenced via ([tablename].)?[varname].
     */
    class TSVariableGetExpression extends BaseTSExpression {
        constructor(tableGroupExpression) {
            super();
            this.tableGroupExpression = tableGroupExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const evaluated = yield this.tableGroupExpression.evaluate(evalcontext);
                const splitted = CallSplitter.forVariable().split(evalcontext, evaluated.asString());
                return new SingleTSExpressionResult(`${evalcontext.getVar(splitted.tablename, splitted.variablename)}`);
            });
        }
        getExpression() {
            return `%${this.tableGroupExpression.getExpression()}%`;
        }
    }

    /**
     * Simple Line Expression that separates the Output via a Line or other visual cue.
     */
    class TSLineExpression extends BaseTSExpression {
        constructor(alignExpression, widthExpression) {
            super();
            this.alignExpression = alignExpression;
            this.widthExpression = widthExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                this.evaluateAlign(evalcontext);
                this.evaluateWidth(evalcontext);
                return new SingleTSExpressionResult(`<br/>`);
            });
        }
        evaluateAlign(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const align = (yield this.alignExpression.evaluate(evalcontext)).trim();
                const allowed = ['left', 'center', 'right'];
                if (!allowed.includes(align.toLowerCase()))
                    throw Error(`Align was '${align}', allowed values '${allowed.join(',')}'`);
                return align;
            });
        }
        evaluateWidth(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return (yield this.widthExpression.evaluate(evalcontext)).asInt();
            });
        }
        getExpression() {
            return `{Line~${this.alignExpression.getExpression()},${this.widthExpression.getExpression()}%}`;
        }
    }

    /**
     * Expression representing the "{CR~}" function.
     */
    class TSNewlineExpression extends BaseTSExpression {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return new SingleTSExpressionResult('<br/>');
            });
        }
        getExpression() {
            return '{CR~}';
        }
    }

    /**
     * Basic class for all Math Terms not directly instantiated but extended.
     */
    class BaseMathTerm extends BaseTSExpression {
        constructor(termA, termB) {
            super();
            this.termA = termA;
            this.termB = termB;
        }
        /**
         * The Term as string.
         * @returns the term's string representation, that is evaluated.
         */
        getExpression() {
            if (!this.termCalc)
                throw Error('TermCalc not defined, cannot getTerm!');
            return `${this.termA.getExpression()}${this.termCalc.operator()}${this.termB.getExpression()}`;
        }
        /**
         * Rolls this term with given evalcontext.
         * @param evalcontext Roll support class to get random results.
         * @returns TermResult with math value and representation of calculation.
         */
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                {
                    if (!this.termCalc)
                        throw Error('TermCalc not defined, cannot roll for result!');
                    const aResult = yield this.termA.evaluate(evalcontext), bResult = yield this.termB.evaluate(evalcontext);
                    return new SingleTSExpressionResult(this.termCalc.calc(aResult.asNumber(), bResult.asNumber()));
                }
            });
        }
    }

    /**
     * MinusTerm is used for "-" calculations.
     */
    class MinusTerm extends BaseMathTerm {
        constructor(termA, termB) {
            super(termA, termB);
            super.termCalc = this;
        }
        calc(a, b) {
            return a - b;
        }
        operator() {
            return '-';
        }
    }

    /**
     * PlusTerm is used for addtion "+" calculation.
     */
    class PlusTerm extends BaseMathTerm {
        constructor(termA, termB) {
            super(termA, termB);
            super.termCalc = this;
        }
        calc(a, b) {
            return a + b;
        }
        operator() {
            return '+';
        }
    }

    /**
     * A modifier for a table group call, consists of the operation "+", "-" or "="(fixed) modifier and the term
     * that represents the modifier.
     */
    class GroupCallModifierTerm extends BaseTSExpression {
        constructor(modifierType, modifierExpression) {
            super();
            this.modifierType = modifierType;
            this.modifierTerm = modifierExpression;
        }
        /**
         * Returns the Expression that represents this Modifier.
         * @returns The expression this Group call modifier translates to.
         */
        getExpression() {
            if (this.modifierType == "none" /* MODIFIERS.none */)
                return '';
            return `${this.modifierType}${this.modifierTerm.getExpression()}`;
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                throw Error('Cannot roll this term Group Calls need runtime information about rolled upon Group to get maxValue for range');
            });
        }
        /**
         * Modifies a TSExpression representing the Group call to apply correct modification.
         * @param rollTerm the roll to modify.
         * @returns Term that evaluates based on given rollTerm to correct result.
         */
        modify(rollTerm) {
            if (this.modifierType == "none" /* MODIFIERS.none */) {
                return rollTerm;
            }
            else if (this.modifierType == "-" /* MODIFIERS.minus */) {
                return new MinusTerm(rollTerm, this.modifierTerm);
            }
            else if (this.modifierType == "+" /* MODIFIERS.plus */) {
                return new PlusTerm(rollTerm, this.modifierTerm);
            }
            else if (this.modifierType == "=" /* MODIFIERS.equal */) {
                return this.modifierTerm;
            }
            throw Error(`Modfier Type '${this.modifierType}' unknown cannot create Term!`);
        }
        /**
         * Creates a new modifier for given values.
         * @param modifierType to create for can be '=', '-' or '+' for changes or 'unmodified'.
         * @param modifierExpression the number to modify with.
         * @returns GroupCallModifierTerm to modify rolls with.
         */
        static create(modifierType, modifierExpression) {
            if (typeof modifierExpression == 'number')
                modifierExpression = new TSTextExpression(`${modifierExpression}`);
            let result;
            switch (modifierType) {
                case "none" /* MODIFIERS.none */:
                    result = GroupCallModifierTerm.createUnmodified();
                    break;
                case "=" /* MODIFIERS.equal */:
                    result = GroupCallModifierTerm.createFixedValue(modifierExpression);
                    break;
                case "+" /* MODIFIERS.plus */:
                    result = GroupCallModifierTerm.createPlus(modifierExpression);
                    break;
                case "-" /* MODIFIERS.minus */:
                    result = GroupCallModifierTerm.createMinus(modifierExpression);
                    break;
                default:
                    throw Error(`Unknown modifier type '${modifierType}'`);
            }
            return result;
        }
        /**
         * Creates a modifier for subtraction.
         * @param modifierExpression to subtract from Roll.
         * @returns Minus Groupcall modifier.
         */
        static createMinus(modifierExpression) {
            return new GroupCallModifierTerm("-" /* MODIFIERS.minus */, modifierExpression);
        }
        /**
         * Creates a modifier for addition.
         * @param modifierExpression to add to Roll.
         * @returns Plus Groupcall modifier.
         */
        static createPlus(modifierExpression) {
            return new GroupCallModifierTerm("+" /* MODIFIERS.plus */, modifierExpression);
        }
        /**
         * Creates a modifier for fixed values.
         * @param modifierExpression to evaluate to get fixed value.
         * @returns Fixe Value Groupcall modifier.
         */
        static createFixedValue(modifierExpression) {
            return new GroupCallModifierTerm("=" /* MODIFIERS.equal */, modifierExpression);
        }
        /**
         * Creates a modifier for unmodified roles.
         * @returns Modifier to leave roll as is.
         */
        static createUnmodified() {
            return new GroupCallModifierTerm("none" /* MODIFIERS.none */, new TSTextExpression('0'));
        }
    }

    /**
     * Expression to evaluate / roll on a tables group. If modifier is "=" set fixed result to true and add
     * Term defining the fixed result. If "+" or "-" are used as modifier add Term that describes the modifier
     * the modifer.
     */
    class TSGroupCallExpression extends BaseTSExpression {
        constructor(rerollable, tableAndGroupExpression, groupCallModifier, params) {
            super();
            this.rerollable = rerollable;
            this.tableAndGroupExpression = tableAndGroupExpression;
            this.groupCallModifier = groupCallModifier ? groupCallModifier : GroupCallModifierTerm.createUnmodified();
            this.params = params;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const tableAndGroup = yield this.tableAndGroupExpression.evaluate(evalcontext);
                const splitted = CallSplitter.forGroup().split(evalcontext, tableAndGroup.asString());
                const tsTable = tstables.tableForName(splitted.tablename);
                if (!tsTable)
                    throw Error(`Table '${splitted.tablename}' is not defined cannot evaluate!`);
                const tsGroup = tsTable.groupForName(splitted.variablename);
                if (!tsGroup)
                    throw Error(`Group '${splitted.variablename}' is not defined cannot evaluate!`);
                let evaledParams = [];
                if (this.params && this.params.length > 0)
                    evaledParams = yield Promise.all(this.params.map((p) => __awaiter(this, void 0, void 0, function* () {
                        return (yield p.evaluate(evalcontext)).asString();
                    })));
                evalcontext.pushCurrentCallTablename(tsTable.name);
                tsTable.setParametersForEvaluationByIndex(evalcontext, evaledParams);
                const result = yield tsGroup.roll(evalcontext, this.groupCallModifier);
                evalcontext.popCurrentCallTablename();
                return new RerollableTSExpressionResult(evalcontext, result, this.rerollable ? this : undefined);
            });
        }
        getExpression() {
            const tableAndGroup = this.tableAndGroupExpression.getExpression();
            const rerollTag = this.rerollable ? '~' : '';
            return `[${rerollTag}${tableAndGroup}${this.groupCallModifier.getExpression()}]`;
        }
    }

    /**
     * Param Expression that returns value for index of a param list.
     */
    class TSParamExpression extends BaseTSExpression {
        constructor(varExpression, indexExpression, parameters) {
            super();
            this.varExpression = varExpression;
            this.indexExpression = indexExpression;
            this.parameters = parameters;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.varExpression.evaluate(evalcontext)).asString().trim();
                const index = yield this.evaluateIndex(evalcontext);
                const param = this.parameters.find((param) => {
                    return param.variable == variable;
                });
                if (!param)
                    throw Error(`No param for variable name '${variable}'`);
                if (index < 1 || index > param.options.length)
                    throw Error(`Index for Options of variable '${variable}' out of bounds was '${index}' allowed '1-${param.options.length}'`);
                return new SingleTSExpressionResult(param.options[index - 1].value);
            });
        }
        evaluateIndex(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return (yield this.indexExpression.evaluate(evalcontext)).asInt();
            });
        }
        getExpression() {
            return `{Param~${this.varExpression.getExpression()},${this.indexExpression.getExpression()}}`;
        }
    }

    class TSDiceCalcExpression extends BaseTSExpression {
        constructor(functionName, innerDiceTerm) {
            super();
            this.functionName = functionName;
            this.innerTerm = innerDiceTerm;
        }
        getExpression() {
            return `{${this.functionName}~${this.innerTerm.getExpression()}}`;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return this.innerTerm.evaluate(evalcontext);
            });
        }
    }

    /**
     * MultTerm is used for "*" calculations.
     */
    class MultTerm extends BaseMathTerm {
        constructor(termA, termB) {
            super(termA, termB);
            super.termCalc = this;
        }
        calc(a, b) {
            return a * b;
        }
        operator() {
            return '*';
        }
    }

    /**
     * Division term for the "/" operator.
     */
    class DivTerm extends BaseMathTerm {
        constructor(termA, termB) {
            super(termA, termB);
            super.termCalc = this;
        }
        calc(a, b) {
            return a / b;
        }
        operator() {
            return '/';
        }
    }

    /**
     * A mathematical Bracket to order the evaluation of mathematical expressions.
     * All operations within the bracket are added to a single term.
     */
    class BracketTerm extends BaseTSExpression {
        constructor(term) {
            super();
            this.term = term;
        }
        getExpression() {
            return `(${this.term.getExpression()})`;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                return this.term.evaluate(evalcontext);
            });
        }
    }

    /**
     * Expression that asks for Input via Callback and returns entered text.
     */
    class TSInputTextExpression extends BaseTSExpression {
        constructor(defaultValue, prompt) {
            super();
            this.defaultValue = defaultValue;
            this.prompt = prompt;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const prompt = (yield this.prompt.evaluate(evalcontext)).asString().trim();
                const value = (yield this.defaultValue.evaluate(evalcontext)).asString().trim();
                const result = yield evalcontext.promptForInputText(prompt, value);
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            return `{InputText~${this.defaultValue.getExpression()},${this.prompt.getExpression()}}`;
        }
    }

    /**
     * Expression that prompts a message to user.
     */
    class TSMsgExpression extends BaseTSExpression {
        constructor(prompt) {
            super();
            this.prompt = prompt;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const prompt = (yield this.prompt.evaluate(evalcontext)).asString().trim();
                yield evalcontext.promptMsg(prompt);
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            return `{Msg~${this.prompt.getExpression()}}`;
        }
    }

    /**
     * Expression that asks for Input from a selected set of options via Callback and returns entered text.
     */
    class TSInputListExpression extends BaseTSExpression {
        constructor(defaultValue, prompt, options) {
            super();
            this.defaultValue = defaultValue;
            this.prompt = prompt;
            this.options = options;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const value = (yield this.defaultValue.evaluate(evalcontext)).asNumber();
                if (value < 1 || value > this.options.length)
                    throw Error(`InputText defaultValue index out of bounds was=${value}, bounds '1-${this.options.length}`);
                const prompt = (yield this.prompt.evaluate(evalcontext)).asString().trim();
                const options = [];
                for (const option of this.options) {
                    const result = yield option.evaluate(evalcontext);
                    options.push(result.asString());
                }
                const result = yield evalcontext.promptForInputList(value, prompt, options);
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const options = this.options.map((e) => e.getExpression()).join(',');
            return `{InputList~${this.defaultValue.getExpression()},${this.prompt.getExpression()},${options}}`;
        }
    }

    /* eslint-disable prefer-const */
    /* eslint-disable @typescript-eslint/no-unused-vars */
    /* eslint-disable @typescript-eslint/no-explicit-any */
    /**
     * Simple helper parsing Text to base 10 int.
     * @returns number parsed int.
     */
    function toInt$1(text) {
      return Number.parseInt(text, 10);
    }


    function peg$subclass$2(child, parent) {
      function C() { this.constructor = child; }
      C.prototype = parent.prototype;
      child.prototype = new C();
    }

    function peg$SyntaxError$2(message, expected, found, location) {
      var self = Error.call(this, message);
      if (Object.setPrototypeOf) {
        Object.setPrototypeOf(self, peg$SyntaxError$2.prototype);
      }
      self.expected = expected;
      self.found = found;
      self.location = location;
      self.name = "SyntaxError";
      return self;
    }

    peg$subclass$2(peg$SyntaxError$2, Error);

    function peg$padEnd$2(str, targetLength, padString) {
      padString = padString || " ";
      if (str.length > targetLength) { return str; }
      targetLength -= str.length;
      padString += padString.repeat(targetLength);
      return str + padString.slice(0, targetLength);
    }

    peg$SyntaxError$2.prototype.format = function(sources) {
      var str = "Error: " + this.message;
      if (this.location) {
        var src = null;
        var k;
        for (k = 0; k < sources.length; k++) {
          if (sources[k].source === this.location.source) {
            src = sources[k].text.split(/\r\n|\n|\r/g);
            break;
          }
        }
        var s = this.location.start;
        var loc = this.location.source + ":" + s.line + ":" + s.column;
        if (src) {
          var e = this.location.end;
          var filler = peg$padEnd$2("", s.line.toString().length);
          var line = src[s.line - 1];
          var last = s.line === e.line ? e.column : line.length + 1;
          str += "\n --> " + loc + "\n"
              + filler + " |\n"
              + s.line + " | " + line + "\n"
              + filler + " | " + peg$padEnd$2("", s.column - 1)
              + peg$padEnd$2("", last - s.column, "^");
        } else {
          str += "\n at " + loc;
        }
      }
      return str;
    };

    peg$SyntaxError$2.buildMessage = function(expected, found) {
      var DESCRIBE_EXPECTATION_FNS = {
        literal: function(expectation) {
          return "\"" + literalEscape(expectation.text) + "\"";
        },

        class: function(expectation) {
          var escapedParts = expectation.parts.map(function(part) {
            return Array.isArray(part)
              ? classEscape(part[0]) + "-" + classEscape(part[1])
              : classEscape(part);
          });

          return "[" + (expectation.inverted ? "^" : "") + escapedParts + "]";
        },

        any: function() {
          return "any character";
        },

        end: function() {
          return "end of input";
        },

        other: function(expectation) {
          return expectation.description;
        }
      };

      function hex(ch) {
        return ch.charCodeAt(0).toString(16).toUpperCase();
      }

      function literalEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/"/g,  "\\\"")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function classEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/\]/g, "\\]")
          .replace(/\^/g, "\\^")
          .replace(/-/g,  "\\-")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function describeExpectation(expectation) {
        return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
      }

      function describeExpected(expected) {
        var descriptions = expected.map(describeExpectation);
        var i, j;

        descriptions.sort();

        if (descriptions.length > 0) {
          for (i = 1, j = 1; i < descriptions.length; i++) {
            if (descriptions[i - 1] !== descriptions[i]) {
              descriptions[j] = descriptions[i];
              j++;
            }
          }
          descriptions.length = j;
        }

        switch (descriptions.length) {
          case 1:
            return descriptions[0];

          case 2:
            return descriptions[0] + " or " + descriptions[1];

          default:
            return descriptions.slice(0, -1).join(", ")
              + ", or "
              + descriptions[descriptions.length - 1];
        }
      }

      function describeFound(found) {
        return found ? "\"" + literalEscape(found) + "\"" : "end of input";
      }

      return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
    };

    function peg$parse$2(input, options) {
      options = options !== undefined ? options : {};

      var peg$FAILED = {};
      var peg$source = options.grammarSource;

      var peg$startRuleFunctions = { GroupFunction: peg$parseGroupFunction };
      var peg$startRuleFunction = peg$parseGroupFunction;

      var peg$c0 = "[";
      var peg$c1 = ".";
      var peg$c2 = "]";
      var peg$c3 = "(";
      var peg$c4 = ",";
      var peg$c5 = ")";
      var peg$c6 = ":";

      var peg$r0 = /^[=+\-]/;
      var peg$r1 = /^[1-9]/;
      var peg$r2 = /^[0-9]/;
      var peg$r3 = /^[a-z0-9 _\-]/i;
      var peg$r4 = /^[\t ]/;

      var peg$e0 = peg$literalExpectation("[", false);
      var peg$e1 = peg$literalExpectation(".", false);
      var peg$e2 = peg$literalExpectation("]", false);
      var peg$e3 = peg$literalExpectation("(", false);
      var peg$e4 = peg$literalExpectation(",", false);
      var peg$e5 = peg$literalExpectation(")", false);
      var peg$e6 = peg$classExpectation(["=", "+", "-"], false, false);
      var peg$e7 = peg$literalExpectation(":", false);
      var peg$e8 = peg$classExpectation([["1", "9"]], false, false);
      var peg$e9 = peg$classExpectation([["0", "9"]], false, false);
      var peg$e10 = peg$classExpectation([["a", "z"], ["0", "9"], " ", "_", "-"], false, true);
      var peg$e11 = peg$otherExpectation("Whitespace");
      var peg$e12 = peg$classExpectation(["\t", " "], false, false);

      var peg$f0 = function(table, group, params, count) {
              if (options == undefined) throw Error('Could not parse Call no options provided!');
              options.tablename = table;
              if (group && group.length > 0) options.groupname = group;
              options.parameters = params;
              if (count && count.length > 0) options.rollCount = count;
            };
      var peg$f1 = function(head, tail) { return [head, ...tail]; };
      var peg$f2 = function(modType, modifier) {
                if (options == undefined) throw Error('Could not parse Call no options provided!');
                options.modifier = modType;
                options.modifierValue = toInt$1(modifier);
              };
      var peg$f3 = function(first, tail) { return [first, ...tail].join(''); };

      var peg$currPos = 0;
      var peg$posDetailsCache = [{ line: 1, column: 1 }];
      var peg$maxFailPos = 0;
      var peg$maxFailExpected = [];
      var peg$silentFails = 0;

      var peg$result;

      if ("startRule" in options) {
        if (!(options.startRule in peg$startRuleFunctions)) {
          throw new Error("Can't start parsing from rule \"" + options.startRule + "\".");
        }

        peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
      }

      function peg$literalExpectation(text, ignoreCase) {
        return { type: "literal", text: text, ignoreCase: ignoreCase };
      }

      function peg$classExpectation(parts, inverted, ignoreCase) {
        return { type: "class", parts: parts, inverted: inverted, ignoreCase: ignoreCase };
      }

      function peg$endExpectation() {
        return { type: "end" };
      }

      function peg$otherExpectation(description) {
        return { type: "other", description: description };
      }

      function peg$computePosDetails(pos) {
        var details = peg$posDetailsCache[pos];
        var p;

        if (details) {
          return details;
        } else {
          p = pos - 1;
          while (!peg$posDetailsCache[p]) {
            p--;
          }

          details = peg$posDetailsCache[p];
          details = {
            line: details.line,
            column: details.column
          };

          while (p < pos) {
            if (input.charCodeAt(p) === 10) {
              details.line++;
              details.column = 1;
            } else {
              details.column++;
            }

            p++;
          }

          peg$posDetailsCache[pos] = details;

          return details;
        }
      }

      function peg$computeLocation(startPos, endPos) {
        var startPosDetails = peg$computePosDetails(startPos);
        var endPosDetails = peg$computePosDetails(endPos);

        return {
          source: peg$source,
          start: {
            offset: startPos,
            line: startPosDetails.line,
            column: startPosDetails.column
          },
          end: {
            offset: endPos,
            line: endPosDetails.line,
            column: endPosDetails.column
          }
        };
      }

      function peg$fail(expected) {
        if (peg$currPos < peg$maxFailPos) { return; }

        if (peg$currPos > peg$maxFailPos) {
          peg$maxFailPos = peg$currPos;
          peg$maxFailExpected = [];
        }

        peg$maxFailExpected.push(expected);
      }

      function peg$buildStructuredError(expected, found, location) {
        return new peg$SyntaxError$2(
          peg$SyntaxError$2.buildMessage(expected, found),
          expected,
          found,
          location
        );
      }

      function peg$parseGroupFunction() {
        var s0, s1, s3, s4, s5, s6, s8, s10, s11;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 91) {
          s1 = peg$c0;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseName();
          if (s3 !== peg$FAILED) {
            s4 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 46) {
              s5 = peg$c1;
              peg$currPos++;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s5 !== peg$FAILED) {
              s6 = peg$parseName();
              if (s6 !== peg$FAILED) {
                s4 = s6;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            s5 = peg$parse_();
            s6 = peg$parseModifier();
            if (s6 === peg$FAILED) {
              s6 = null;
            }
            peg$parse_();
            s8 = peg$parseParams();
            if (s8 === peg$FAILED) {
              s8 = null;
            }
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 93) {
              s10 = peg$c2;
              peg$currPos++;
            } else {
              s10 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e2); }
            }
            if (s10 !== peg$FAILED) {
              s11 = peg$parseCount();
              if (s11 === peg$FAILED) {
                s11 = null;
              }
              s0 = peg$f0(s3, s4, s8, s11);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseParams() {
        var s0, s1, s2, s3, s4, s6, s8;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 40) {
          s1 = peg$c3;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e3); }
        }
        if (s1 !== peg$FAILED) {
          s2 = peg$parseName();
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          s3 = [];
          s4 = peg$currPos;
          peg$parse_();
          if (input.charCodeAt(peg$currPos) === 44) {
            s6 = peg$c4;
            peg$currPos++;
          } else {
            s6 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e4); }
          }
          if (s6 !== peg$FAILED) {
            peg$parse_();
            s8 = peg$parseName();
            if (s8 === peg$FAILED) {
              s8 = null;
            }
            s4 = s8;
          } else {
            peg$currPos = s4;
            s4 = peg$FAILED;
          }
          while (s4 !== peg$FAILED) {
            s3.push(s4);
            s4 = peg$currPos;
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 44) {
              s6 = peg$c4;
              peg$currPos++;
            } else {
              s6 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e4); }
            }
            if (s6 !== peg$FAILED) {
              peg$parse_();
              s8 = peg$parseName();
              if (s8 === peg$FAILED) {
                s8 = null;
              }
              s4 = s8;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
          }
          if (input.charCodeAt(peg$currPos) === 41) {
            s4 = peg$c5;
            peg$currPos++;
          } else {
            s4 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e5); }
          }
          if (s4 !== peg$FAILED) {
            s0 = peg$f1(s2, s3);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseModifier() {
        var s0, s1, s3;

        s0 = peg$currPos;
        s1 = peg$parseModifierType();
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseint();
          if (s3 !== peg$FAILED) {
            s0 = peg$f2(s1, s3);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseModifierType() {
        var s0, s1;

        s0 = peg$currPos;
        if (peg$r0.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e6); }
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      function peg$parseCount() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 58) {
          s1 = peg$c6;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e7); }
        }
        if (s1 !== peg$FAILED) {
          if (peg$r1.test(input.charAt(peg$currPos))) {
            s2 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e8); }
          }
          if (s2 !== peg$FAILED) {
            s3 = [];
            if (peg$r2.test(input.charAt(peg$currPos))) {
              s4 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e9); }
            }
            while (s4 !== peg$FAILED) {
              s3.push(s4);
              if (peg$r2.test(input.charAt(peg$currPos))) {
                s4 = input.charAt(peg$currPos);
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e9); }
              }
            }
            s0 = peg$f3(s2, s3);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseName() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r3.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e10); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r3.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e10); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      function peg$parse_() {
        var s0, s1;

        peg$silentFails++;
        s0 = [];
        if (peg$r4.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e12); }
        }
        while (s1 !== peg$FAILED) {
          s0.push(s1);
          if (peg$r4.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e12); }
          }
        }
        peg$silentFails--;
        s1 = peg$FAILED;
        if (peg$silentFails === 0) { peg$fail(peg$e11); }

        return s0;
      }

      function peg$parseint() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r2.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e9); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r2.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e9); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      peg$result = peg$startRuleFunction();

      if (peg$result !== peg$FAILED && peg$currPos === input.length) {
        return peg$result;
      } else {
        if (peg$result !== peg$FAILED && peg$currPos < input.length) {
          peg$fail(peg$endExpectation());
        }

        throw peg$buildStructuredError(
          peg$maxFailExpected,
          peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
          peg$maxFailPos < input.length
            ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1)
            : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
        );
      }
    }

    var peggycall = {
      SyntaxError: peg$SyntaxError$2,
      parse: peg$parse$2
    };

    class Callparser {
        parse(call, options) {
            peggycall.parse(call, options);
        }
    }
    const callparser = new Callparser();

    class TableCallValues {
        constructor() {
            this.tablename = '';
            this.groupname = 'Start';
            this.modifier = "none" /* MODIFIERS.none */;
            this.modifierValue = 0;
            this.parameters = [];
            this.rollCount = 1;
        }
        /**
         * Checks if table has parameters and if all params are provided by call, if not returns true.
         * @returns boolean true if table needs parameters set otherwise false.
         */
        needsParameters() {
            var _a;
            let result = false;
            if (this.table) {
                const numParams = this.table.parameters.length;
                if (numParams > 0) {
                    result = this.parameters == null || ((_a = this.parameters) === null || _a === void 0 ? void 0 : _a.length) !== numParams;
                }
            }
            return result;
        }
        /**
         * Creates a Tablesmith call expression in format:
         * '['[tablename].[groupname]([modifier][modifiervalue])?(param1,..,param-n)?']:rollCount'
         * @returns Expression for Tablesmith evaluate.
         */
        createExpression() {
            this.updateNames();
            let mod = '';
            let params = '';
            let count = '';
            if (this.modifier != "none" /* MODIFIERS.none */)
                mod = `${this.modifier}${this.modifierValue}`;
            if (this.parameters && this.parameters.length > 0)
                params = `(${this.parameters.join(',')})`;
            if (this.rollCount && this.rollCount > 1)
                count = `:${this.rollCount}`;
            return `[${this.tablename}.${this.groupname}${mod}${params}]${count}`;
        }
        /**
         * Updates Table and group name from set Table and group object, if objects are not set leaves
         * text values as is.
         */
        updateNames() {
            this.tablename = this.table ? this.table.name : this.tablename;
            this.groupname = this.group ? this.group.name : this.groupname;
        }
        /**
         * Sets table to given value and updates names.
         * @param table to set.
         */
        setTable(table) {
            this.table = table;
            this.updateNames();
        }
    }

    /**
     * Expression to evaluate / roll on a tables group. If modifier is "=" set fixed result to true and add
     * Term defining the fixed result. If "+" or "-" are used as modifier add Term that describes the modifier
     * the modifer.
     */
    class TSGenerateExpression extends BaseTSExpression {
        constructor(typeExpression, textExpression, groupCallExpression) {
            super();
            this.typeExpression = typeExpression;
            this.textExpression = textExpression;
            this.groupCallExpression = groupCallExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const type = (yield this.typeExpression.evaluate(evalcontext)).asString();
                if (type != '0')
                    throw Error(`Type for Generate '${type}' unknown, only supports type=0`);
                let result;
                if (!evalcontext.isReroll()) {
                    const text = yield this.textExpression.evaluate(evalcontext);
                    const textResult = new SingleTSExpressionResult(text.asString());
                    result = new RerollableTSExpressionResult(evalcontext, textResult, this);
                }
                else
                    result = yield this.generateGroupCall(evalcontext);
                return result;
            });
        }
        generateGroupCall(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const call = yield this.evaluateCall(evalcontext);
                const callValues = new TableCallValues();
                callparser.parse(call, callValues);
                const table = tstables.tableForName(callValues.tablename);
                if (!table)
                    throw Error(`Table for call '${call}' is not defined cannot evaluate!`);
                const group = table.groupForName(callValues.groupname);
                if (!group)
                    throw Error(`Group for call '${call}' is not defined cannot evaluate!`);
                const maxValue = group.getMaxValue();
                const groupCallModifier = GroupCallModifierTerm.create(callValues.modifier, callValues.modifierValue);
                const innerDiceTerm = new InnerDiceTerm(new IntTerm(1), new IntTerm(maxValue));
                const termResult = yield groupCallModifier.modify(innerDiceTerm).evaluate(evalcontext);
                const evaledParams = callValues.parameters ? callValues.parameters : [];
                evalcontext.pushCurrentCallTablename(table.name);
                table.setParametersForEvaluationByIndex(evalcontext, evaledParams);
                const result = yield group.result(evalcontext, termResult.asNumber());
                evalcontext.popCurrentCallTablename();
                return new RerollableTSExpressionResult(evalcontext, result, this);
            });
        }
        evaluateCall(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let call = (yield this.groupCallExpression.evaluate(evalcontext)).asString();
                if (call.length == 0 || call[0] !== '~')
                    throw Error(`Generate Call must start with '~' got '${call}'`);
                call = call.slice(1);
                const match = call.match(/^[^.(]+(\..+)?(\(.+\))?$/);
                call = match && (match[1] || match[2]) ? call : `${evalcontext.getCurrentCallTablename()}.${call}`;
                return '[' + call + ']';
            });
        }
        getExpression() {
            const type = this.typeExpression.getExpression();
            const text = this.textExpression.getExpression();
            const groupCall = this.groupCallExpression.getExpression();
            return `{Generate~${type},${text},${groupCall}}`;
        }
    }

    /**
     * Class for TS-Function DSCount, getting size of Store.
     */
    class TSDSCountExpression extends BaseTSExpression {
        constructor(storeVariableExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const store = evalcontext.readStores.get(variable);
                if (!store)
                    throw Error(`No Datastore read under variable '${variable}'`);
                return new SingleTSExpressionResult(store.size());
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            return `{DSCount~${variable}}`;
        }
    }

    /**
     * Dataset store based on an array of unknown objects.
     */
    class ObjectArrayDSStore {
        constructor(name, data = []) {
            this.name = name;
            this.data = data;
            this.fields = new Map();
            if (this.data.length > 0)
                this.initFields();
        }
        setName(name) {
            this.name = name;
        }
        /**
         * Inializes the fields from definition object in loaded data.
         */
        initFields() {
            const definition = this.getEntry(0);
            Object.getOwnPropertyNames(definition).forEach((p) => {
                this.addField(p, definition[p]);
            });
        }
        /**
         * Creates a new Entry initialized with default vales and pushes it to end of store.
         * @returns newly created entry, that is already added to store.
         */
        createEntry() {
            const entry = {};
            for (const [field, defaultvalue] of this.fields) {
                Object.defineProperty(entry, field, {
                    value: defaultvalue,
                    writable: true,
                });
            }
            this.data.push(entry);
            return entry;
        }
        /**
         * Removes index from store.
         * @param index to remove from store.
         */
        removeEntry(index) {
            if (index < 1 || index > this.size())
                throw Error(`Can not remove entry index '${index}' out of bounds=1-${this.size()}`);
            this.data.splice(index, 1);
        }
        /**
         * Returns number of stored entries.
         * @returns number of stored entries.
         */
        size() {
            return this.data.length - 1;
        }
        /**
         * Returns all fields for entries in this Store.
         * @returns all field names as string[];
         */
        getFields() {
            return [...this.fields.keys()];
        }
        /**
         * Returns if field exists for name.
         * @param name of field to check.
         */
        hasField(name) {
            return this.fields.has(name);
        }
        /**
         * Adds field that is valid for this DSStore object.
         * @param name to add as valid field.
         * @param defaultvalue to set for field.
         */
        addField(name, defaultvalue) {
            if (this.data.length === 0)
                this.createEntry();
            Object.defineProperty(this.getEntry(0), name, {
                value: defaultvalue,
                writable: true,
            });
            this.fields.set(name, defaultvalue);
        }
        /**
         * Returns the value of field in entry at index.
         * @param index of Entry to get field from.
         * @param fieldName to get.
         * @returns string value of field for entry.
         */
        getEntryField(index, fieldName) {
            if (index < 1 || index > this.size())
                throw Error(`Cannot get field '${fieldName}' for index '${index}' out of bounds '1-${this.size()}`);
            this.checkField(fieldName);
            const fieldValue = this.getEntry(index)[fieldName];
            return fieldValue;
        }
        checkField(fieldName) {
            if (!this.fields.has(fieldName))
                throw Error(`Cannot get field '${fieldName}' undefined, valid fields '${[...this.fields.keys()].join(',')}'`);
        }
        /**
         * Returns all values as string array for given field.
         * @param fieldName to get values for.
         * @returns array of all field values.
         */
        fieldValues(fieldName) {
            this.checkField(fieldName);
            return this.data.slice(1).map((e) => {
                const entry = e;
                return entry[fieldName];
            });
        }
        /**
         * Filters Dataset and returns all indices that match value with operator.
         * @param startIndex for search.
         * @param fieldName to filter value in.
         * @param operator as string for comparison operation.
         * @param value to compare to with operator.
         * @returns all indices that match the filter.
         */
        filter(startIndex, fieldName, operator, value) {
            this.checkField(fieldName);
            const matches = this.data.slice(startIndex).map((e, index) => {
                const realIndex = index + startIndex;
                const indexMatch = startIndex <= realIndex;
                const entry = e;
                const fieldValue = entry[fieldName];
                const fieldMatch = this.fieldMatches(fieldValue, operator, value);
                return indexMatch && fieldMatch ? realIndex : -1;
            });
            return matches.filter((i) => {
                return i > 0;
            });
        }
        fieldMatches(fieldValue, operator, value) {
            let result = false;
            const fieldAsNumber = Number.parseFloat(fieldValue);
            const valueAsNumber = Number.parseFloat(value);
            const asNumber = !Number.isNaN(fieldAsNumber) && !Number.isNaN(valueAsNumber);
            switch (operator) {
                case '<':
                    result = asNumber ? fieldAsNumber < valueAsNumber : fieldValue < value;
                    break;
                case '>':
                    result = asNumber ? fieldAsNumber > valueAsNumber : fieldValue > value;
                    break;
                case '=':
                case '~':
                    result = asNumber ? fieldAsNumber === valueAsNumber : fieldValue === value;
                    break;
                case '<=':
                    result = asNumber ? fieldAsNumber <= valueAsNumber : fieldValue <= value;
                    break;
                case '>=':
                    result = asNumber ? fieldAsNumber >= valueAsNumber : fieldValue >= value;
                    break;
                case '!=':
                case '!~':
                    result = asNumber ? fieldAsNumber != valueAsNumber : fieldValue != value;
                    break;
                default:
                    throw Error(`Unknown operator for field comparision '${operator}'`);
            }
            return result;
        }
        /**
         * Shuffles this DSStore.
         */
        shuffle() {
            const array = this.data.slice(1);
            let currentIndex = array.length, randomIndex;
            // While there remain elements to shuffle...
            while (currentIndex != 0) {
                // Pick a remaining element...
                randomIndex = Math.floor(Math.random() * currentIndex);
                currentIndex--;
                // And swap it with the current element.
                [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
            }
            this.data.splice(1, this.data.length - 1, ...array);
        }
        /**
         * Returns entry.
         * @param index of entry.
         * @returns entry at index.
         */
        getEntry(index) {
            return this.data[index];
        }
        /**
         * Name of this store.
         * @returns name.
         */
        getName() {
            return this.name;
        }
        /**
         * Serializes this store to JSON and returns it.
         * @returns string JSON.stringify for stores data.
         */
        getDataAsJsonString() {
            return JSON.stringify(this.data, this.getFields());
        }
    }

    /**
     * Class for TS-Function DSCreate, creating Dataset with default values.
     */
    class TSDSCreateExpression extends BaseTSExpression {
        constructor(storeVariableExpression, fieldsExpressions) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.fieldsExpressions = fieldsExpressions;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const dsStore = new ObjectArrayDSStore(variable);
                for (const field of this.fieldsExpressions) {
                    const name = (yield field.name.evaluate(evalcontext)).asString();
                    const defaultvalue = (yield field.value.evaluate(evalcontext)).asString();
                    dsStore.addField(name, defaultvalue);
                }
                evalcontext.createDSStore(variable, dsStore);
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const fields = this.fieldsExpressions
                .map((field) => {
                return field.getExpression();
            })
                .join(',');
            return `{DSCreate~${variable},${fields}}`;
        }
    }

    class DSFieldExpression {
        constructor(name, value) {
            this.name = name;
            this.value = value;
        }
        /**
         * String representation for getExpression calls.
         * @returns string representation of this field.
         */
        getExpression() {
            return `${this.name.getExpression()},${this.value.getExpression()}`;
        }
    }

    /**
     * Class for TS-Function DSGet, to retrieve single fields from a Dataset.
     */
    class TSDSGetExpression extends BaseTSExpression {
        constructor(storeVariableExpression, indexExpression, fieldNameExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.indexExpression = indexExpression;
            this.fieldNameExpression = fieldNameExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const index = (yield this.indexExpression.evaluate(evalcontext)).asInt();
                const fieldName = (yield this.fieldNameExpression.evaluate(evalcontext)).asString();
                const result = evalcontext.getDSStoreEntryField(variable, index, fieldName);
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const index = this.indexExpression.getExpression();
            const fieldName = this.fieldNameExpression.getExpression();
            return `{DSGet~${variable},${index},${fieldName}}`;
        }
    }

    /**
     * Class for TS-Function DSRead and DSWrite, loading a store from backend.
     */
    class TSDSStoreExpression extends BaseTSExpression {
        constructor(name, storeVariableExpression, storenameExpression) {
            super();
            this.name = name;
            this.storeVariableExpression = storeVariableExpression;
            this.storenameExpression = storenameExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const storename = (yield this.storenameExpression.evaluate(evalcontext)).asString();
                switch (this.name) {
                    case 'DSRead':
                        yield evalcontext.readDSStore(variable, storename);
                        break;
                    case 'DSWrite':
                        yield evalcontext.writeDSStore(variable, storename);
                        break;
                    default:
                        throw Error(`Unknown DSStore expression '${this.name}'`);
                }
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const storename = this.storenameExpression.getExpression();
            return `{${this.name}~${variable},${storename}}`;
        }
    }

    /**
     * Class for TS-Function DSCreate, creating Dataset with default values.
     */
    class TSDSAddExpression extends BaseTSExpression {
        constructor(name, storeVariableExpression, fieldsExpressions) {
            super();
            this.name = name;
            this.storeVariableExpression = storeVariableExpression;
            this.fieldsExpressions = fieldsExpressions;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const dsStore = evalcontext.readStores.get(variable);
                if (!dsStore)
                    throw Error(`Could not add to undefined DSStore '${variable}'`);
                const entry = dsStore.createEntry();
                for (const field of this.fieldsExpressions) {
                    const name = (yield field.name.evaluate(evalcontext)).asString();
                    const value = (yield field.value.evaluate(evalcontext)).asString();
                    Object.defineProperty(entry, name, {
                        value: value,
                        writable: true,
                    });
                }
                const result = this.name === 'DSAdd' ? dsStore.size() : '';
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const fields = this.fieldsExpressions
                .map((field) => {
                return field.getExpression();
            })
                .join(',');
            return `{${this.name}~${variable},${fields}}`;
        }
    }

    /**
     * Class for TS-Function DSSet setting values.
     */
    class TSDSSetExpression extends BaseTSExpression {
        constructor(name, storeVariableExpression, fieldsExpressions, indexExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.fieldsExpressions = fieldsExpressions;
            this.indexExpression = indexExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const dsStore = evalcontext.readStores.get(variable);
                if (!dsStore)
                    throw Error(`Could not set in undefined DSStore '${variable}'`);
                const entry = yield this.entryForFunction(dsStore, evalcontext);
                for (const field of this.fieldsExpressions) {
                    const name = (yield field.name.evaluate(evalcontext)).asString();
                    const value = (yield field.value.evaluate(evalcontext)).asString();
                    if (!dsStore.hasField(name))
                        throw Error(`Could not set field '${name}', fields ${dsStore.getFields().join(',')}`);
                    Object.defineProperty(entry, name, {
                        value: value,
                        writable: true,
                    });
                }
                return new SingleTSExpressionResult('');
            });
        }
        entryForFunction(dsStore, evalcontext) {
            var _a, _b;
            return __awaiter(this, void 0, void 0, function* () {
                const indexResult = yield ((_a = this.indexExpression) === null || _a === void 0 ? void 0 : _a.evaluate(evalcontext));
                if (!indexResult)
                    throw Error(`Cannot DSSet missing index from expression=${(_b = this.indexExpression) === null || _b === void 0 ? void 0 : _b.getExpression()}`);
                const index = indexResult.asInt();
                const size = dsStore.size();
                if (index < 1 || index > size)
                    throw Error(`Cannot DSSet index '${index}' out of bounds=1-${size}`);
                return dsStore.getEntry(index);
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const fields = this.fieldsExpressions
                .map((field) => {
                return field.getExpression();
            })
                .join(',');
            const index = this.indexExpression.getExpression();
            return `{DSSet~${variable},${index},${fields}}`;
        }
    }

    /**
     * Class for TS-Function DSCalc, getting size of Store.
     */
    class TSDSCalcExpression extends BaseTSExpression {
        constructor(storeVariableExpression, operationExpression, fieldExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.operationExpression = operationExpression;
            this.fieldExpression = fieldExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const store = evalcontext.readStores.get(variable);
                if (!store)
                    throw Error(`No Datastore read under variable '${variable}'`);
                const operation = (yield this.operationExpression.evaluate(evalcontext)).asString();
                const field = (yield this.fieldExpression.evaluate(evalcontext)).asString();
                let result = store.fieldValues(field).reduce((sum, current) => sum + Number.parseFloat(current), 0.0);
                switch (operation) {
                    case 'Avg':
                        if (store.size() > 0)
                            result = result / store.size();
                        break;
                    case 'Sum':
                        // already calculated
                        break;
                    default:
                        throw Error(`Unknown operation for DSCalc '${operation}'`);
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const operation = this.operationExpression.getExpression();
            const field = this.fieldExpression.getExpression();
            return `{DSCalc~${variable},${operation},${field}}`;
        }
    }

    /**
     * Class for TS-Function DSRandomize
     */
    class TSDSRandomizeExpression extends BaseTSExpression {
        constructor(storeVariableExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const store = evalcontext.readStores.get(variable);
                if (!store)
                    throw Error(`No Datastore read under variable '${variable}'`);
                store.shuffle();
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            return `{DSRandomize~${variable}}`;
        }
    }

    /**
     * Class for TS-Function DSRemove
     */
    class TSDSRemoveExpression extends BaseTSExpression {
        constructor(name, storeVariableExpression, indexExpression) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.indexExpression = indexExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const store = evalcontext.readStores.get(variable);
                if (!store)
                    throw Error(`No Datastore read under variable '${variable}'`);
                const index = (yield this.indexExpression.evaluate(evalcontext)).asInt();
                store.removeEntry(index);
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const index = this.indexExpression.getExpression();
            return `{DSRemove~${variable},${index}}`;
        }
    }

    /**
     * Class for TS-Function DSFind.
     */
    class TSDSFindExpression extends BaseTSExpression {
        constructor(storeVariableExpression, startIndexExpression, fieldsExpressions) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.startIndexExpression = startIndexExpression;
            this.fieldsExpressions = fieldsExpressions;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.storeVariableExpression.evaluate(evalcontext)).asString();
                const store = evalcontext.readStores.get(variable);
                if (!store)
                    throw Error(`No Datastore read under variable '${variable}'`);
                const start = (yield this.startIndexExpression.evaluate(evalcontext)).asInt();
                let indices = [];
                for (const [currentFieldIndex, field] of this.fieldsExpressions.entries()) {
                    const fieldName = (yield field.name.evaluate(evalcontext)).trim();
                    const compareValue = (yield field.value.evaluate(evalcontext)).asString();
                    const matchingIndices = store.filter(start, fieldName, field.operator, compareValue);
                    if (currentFieldIndex === 0)
                        indices = matchingIndices;
                    else
                        indices = this.reduceMatch(indices, matchingIndices);
                }
                return new SingleTSExpressionResult(indices.length > 0 ? indices[0] : -1);
            });
        }
        reduceMatch(match1, match2) {
            const reduced = [];
            for (const num of match1) {
                if (match2.includes(num))
                    reduced.push(num);
            }
            return reduced;
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const index = this.startIndexExpression.getExpression();
            const fields = this.fieldsExpressions
                .map((field) => {
                return field.getExpression();
            })
                .join(',');
            return `{DSFind~${variable},${index},${fields}}`;
        }
    }

    class DSFieldCompareExpression {
        constructor(name, operator, value) {
            this.name = name;
            this.operator = operator;
            this.value = value;
        }
        /**
         * String representation for getExpression calls.
         * @returns string representation of this field comparison.
         */
        getExpression() {
            return `${this.name.getExpression().trim()}${this.operator}${this.value.getExpression().trim()}`;
        }
    }

    /**
     * Simple Text Expression as value of a Range in a Group or part of the value, i.e. prefix or suffix to a TermExpression.
     */
    class TSFormatExpression extends BaseTSExpression {
        constructor(name, expressions) {
            super();
            this.name = name;
            this.expressions = expressions;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const text = yield this.expressions.evaluate(evalcontext);
                let result;
                switch (this.name) {
                    case 'Bold':
                        result = new SingleTSExpressionResult(`<b>${text.asString()}</b>`);
                        break;
                    case 'Italic':
                        result = new SingleTSExpressionResult(`<em>${text.asString()}</em>`);
                        break;
                    default:
                        throw Error(`Unknown Format function '${this.name}!'`);
                }
                return result;
            });
        }
        getExpression() {
            return `{${this.name}~${this.expressions.getExpression()}}`;
        }
    }

    /**
     * Simple Color Expression that colors an output part.
     */
    class TSColorExpression extends BaseTSExpression {
        constructor(colorExpression, textExpression) {
            super();
            this.colorExpression = colorExpression;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const color = (yield this.colorExpression.evaluate(evalcontext)).asString();
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                return new SingleTSExpressionResult(`<span style="color: ${color}">${text}</span>`);
            });
        }
        getExpression() {
            return `{Color~${this.colorExpression.getExpression()},${this.textExpression.getExpression()}}`;
        }
    }

    /**
     * Simple Text Expression as value of a Range in a Group or part of the value, i.e. prefix or suffix to a TermExpression.
     */
    class TSPictureExpression extends BaseTSExpression {
        constructor(pathExpression) {
            super();
            this.pathExpression = pathExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const path = (yield this.pathExpression.evaluate(evalcontext)).asString();
                return new SingleTSExpressionResult(`<img src="${path}" />`);
            });
        }
        getExpression() {
            return `{Picture~${this.pathExpression.getExpression()}}`;
        }
    }

    /**
     * Finds index of text in text, starting with index 1 not 0.
     */
    class TSFindExpression extends BaseTSExpression {
        constructor(indexExpression, searchExpression, textExpression) {
            super();
            this.indexExpression = indexExpression;
            this.searchExpression = searchExpression;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const index = (yield this.indexExpression.evaluate(evalcontext)).asInt();
                const search = (yield this.searchExpression.evaluate(evalcontext)).asString();
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                const found = text.indexOf(search, index - 1);
                return new SingleTSExpressionResult(found + 1);
            });
        }
        getExpression() {
            const index = this.indexExpression.getExpression();
            const search = this.searchExpression.getExpression();
            const text = this.textExpression.getExpression();
            return `{Find~${index},${search},${text}}`;
        }
    }

    /**
     * Replace Expression to replace text with other text.
     */
    class TSReplaceExpression extends BaseTSExpression {
        constructor(name, searchExpression, replaceExpression, textExpression) {
            super();
            this.name = name;
            this.searchExpression = searchExpression;
            this.replaceExpression = replaceExpression;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let search = (yield this.searchExpression.evaluate(evalcontext)).asString();
                let replace = (yield this.replaceExpression.evaluate(evalcontext)).asString();
                if (this.name === 'CommaReplace') {
                    if (search.trim() === '0')
                        search = ',';
                    else if (search.trim() === '1') {
                        search = replace;
                        replace = ',';
                    }
                    else
                        throw Error(`Cannot CommaReplace unknown type '${search}' valid values=0,1`);
                }
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                const replaced = text.replace(this.createSearchRegex(search), replace);
                return new SingleTSExpressionResult(replaced);
            });
        }
        createSearchRegex(regex) {
            const pattern = regex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
            return new RegExp(pattern, 'g');
        }
        getExpression() {
            const search = this.searchExpression.getExpression();
            const replace = this.replaceExpression.getExpression();
            const text = this.textExpression.getExpression();
            return `{${this.name}~${search},${replace},${text}}`;
        }
    }

    /**
     * Simple Text changing functions.
     */
    class TSTextTransformExpression extends BaseTSExpression {
        constructor(name, textExpression) {
            super();
            this.name = name;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                let result;
                switch (this.name) {
                    case 'AorAn':
                        result = this.isVowelStart(text) ? `an ${text}` : `a ${text}`;
                        break;
                    case 'Cap':
                        result = text.charAt(0).toUpperCase() + text.slice(1);
                        break;
                    case 'CapEachWord':
                        result = this.capEachWord(text);
                        break;
                    case 'LCase':
                        result = text.toLowerCase();
                        break;
                    case 'Length':
                        result = text.length;
                        break;
                    case 'Trim':
                        result = text.trim();
                        break;
                    case 'UCase':
                        result = text.toUpperCase();
                        break;
                    case 'VowelStart':
                        result = this.isVowelStart(text) ? '1' : '0';
                        break;
                    default:
                        throw Error(`Unknown function '${this.name}'`);
                }
                return new SingleTSExpressionResult(result);
            });
        }
        capEachWord(text) {
            return text
                .split(' ')
                .map((word) => {
                return word.charAt(0).toUpperCase() + word.slice(1);
            })
                .join(' ');
        }
        isVowelStart(text) {
            return text.match(/[aeiou].*/i) !== null;
        }
        getExpression() {
            return `{${this.name}~${this.textExpression.getExpression()}}`;
        }
    }

    /**
     * List of TS Functions with correct case.
     */
    const NAMES = [
        'Abs',
        'And',
        'Bold',
        'Italic',
        'Calc',
        'Dice',
        'AorAn',
        'Cap',
        'CapEachWord',
        'LCase',
        'Length',
        'UCase',
        'Trim',
        'VowelStart',
        'Count',
        'Ceil',
        'Char',
        'CR',
        'Color',
        'CommaReplace',
        'DSCount',
        'DSAdd',
        'DSAddNR',
        'DSCalc',
        'DSCreate',
        'DSFind',
        'DSGet',
        'DSSet',
        'DSRandomize',
        'DSRemove',
        'DSRead',
        'DSReadOrCreate',
        'DSWrite',
        'Floor',
        'Find',
        'Generate',
        'InputList',
        'InputText',
        'IsNumber',
        'Msg',
        'If',
        'IIf',
        'LastRoll',
        'Left',
        'Line',
        'Lockout',
        'Loop',
        'Min',
        'MinVal',
        'Max',
        'MaxVal',
        'Mid',
        'Mod',
        'Note',
        'Or',
        'Replace',
        'Reset',
        'Right',
        'Param',
        'Picture',
        'Power',
        'Round',
        'Trunc',
        'Select',
        'Split',
        'Sqrt',
        'Status',
        'Unlock',
        'While',
        'Xor',
    ];
    const NAMES_MAP = new Map();
    NAMES.forEach((name) => {
        NAMES_MAP.set(name.toLowerCase(), name);
    });
    /**
     * Normalizes case of function to default definition.
     * @param name to normalize.
     * @returns TS Function with correct case.
     */
    function normalizeCase(name) {
        const result = NAMES_MAP.get(name.toLowerCase());
        if (!result)
            throw Error(`Unknown function '${name}'`);
        return result;
    }

    /**
     * Status Expression.
     */
    class TSStatusExpression extends BaseTSExpression {
        constructor(statusExpression) {
            super();
            this.statusExpression = statusExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const text = (yield this.statusExpression.evaluate(evalcontext)).asString();
                yield evalcontext.setStatus(text);
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            return `{Status~${this.statusExpression.getExpression()}}`;
        }
    }

    /**
     * Expression that asks for Input via Callback and returns entered text.
     */
    class TSNoteExpression extends BaseTSExpression {
        constructor(textExpression) {
            super();
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const text = (yield this.textExpression.evaluate(evalcontext)).asString().trim();
                const textResult = new SingleTSExpressionResult(text);
                const textExpressionForInput = new TSTextExpression(text);
                const inputTextExpression = new TSInputTextExpression(textExpressionForInput, textExpressionForInput);
                return new NoteTSExpressionResult(evalcontext, textResult, inputTextExpression);
            });
        }
        getExpression() {
            return `{Note~${this.textExpression.getExpression()}}`;
        }
    }

    /**
     * Left and Right Function.
     */
    class TSLeftRightExpression extends BaseTSExpression {
        constructor(name, numberExpression, textExpression) {
            super();
            this.name = name;
            this.numberExpression = numberExpression;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const number = (yield this.numberExpression.evaluate(evalcontext)).asInt();
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                const length = text.length;
                if (number < 0 || number > length)
                    throw Error(`Cannot get '${this.name}' number '${number}' out of bounds 0-${length}`);
                let result;
                switch (this.name) {
                    case 'Char':
                        result = text.slice(number - 1, number);
                        break;
                    case 'Left':
                        result = text.slice(0, number);
                        break;
                    case 'Right':
                        result = text.slice(length - number);
                        break;
                    default:
                        throw Error(`Unknown function '${this.name}'`);
                }
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            return `{${this.name}~${this.numberExpression.getExpression()},${this.textExpression.getExpression()}}`;
        }
    }

    /**
     * Left and Right Function.
     */
    class TSMidExpression extends BaseTSExpression {
        constructor(lengthExpression, startExpression, textExpression) {
            super();
            this.lengthExpression = lengthExpression;
            this.startExpression = startExpression;
            this.textExpression = textExpression;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const length = (yield this.lengthExpression.evaluate(evalcontext)).asInt();
                const start = (yield this.startExpression.evaluate(evalcontext)).asInt();
                const text = (yield this.textExpression.evaluate(evalcontext)).asString();
                if (length < 0 || length + start - 1 > text.length)
                    throw Error(`Cannot get 'Mid' length '${length}' out of bounds 0-${text.length - start} for start '${start}'`);
                if (start < 1 || start > text.length)
                    throw Error(`Cannot get 'Mid' start '${start}' out of bounds 1-${text.length}`);
                const result = text.slice(start - 1, start - 1 + length);
                return new SingleTSExpressionResult(result);
            });
        }
        getExpression() {
            const start = this.startExpression.getExpression();
            const length = this.lengthExpression.getExpression();
            const text = this.textExpression.getExpression();
            return `{Mid~${length},${start},${text}}`;
        }
    }

    /**
     * Splitting variable value to many vars.
     */
    class TSSplitExpression extends BaseTSExpression {
        constructor(splitVariableExpression, separatorExpression, vars) {
            super();
            this.splitVariableExpression = splitVariableExpression;
            this.separatorExpression = separatorExpression;
            this.vars = vars;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                const variable = (yield this.splitVariableExpression.evaluate(evalcontext)).asString();
                const separator = (yield this.separatorExpression.evaluate(evalcontext)).asString();
                const variables = yield Promise.all(this.vars.map((variable) => __awaiter(this, void 0, void 0, function* () { return (yield variable.evaluate(evalcontext)).asString(); })));
                const tablename = evalcontext.getCurrentCallTablename();
                const value = `${evalcontext.getVar(tablename, variable)}`;
                const splitted = value.split(separator);
                splitted.forEach((v, i) => {
                    evalcontext.assignVar(tablename, variables[i], v);
                });
                return new SingleTSExpressionResult('');
            });
        }
        getExpression() {
            const variable = this.splitVariableExpression.getExpression();
            const separator = this.separatorExpression.getExpression();
            const expressions = this.vars.reduce((all, cur) => (all.length > 0 ? all + ',' + cur.getExpression() : cur.getExpression()), '');
            return `{Split~${variable},"${separator}",${expressions}}`;
        }
    }

    /**
     * Class for TS-Function DSCreate, creating Dataset with default values.
     */
    class TSDSReadOrCreateExpression extends BaseTSExpression {
        constructor(storeVariableExpression, storenameExpression, fieldsExpressions) {
            super();
            this.storeVariableExpression = storeVariableExpression;
            this.storenameExpression = storenameExpression;
            this.fieldsExpressions = fieldsExpressions;
        }
        evaluate(evalcontext) {
            return __awaiter(this, void 0, void 0, function* () {
                let result;
                try {
                    const read = new TSDSStoreExpression('DSRead', this.storeVariableExpression, this.storenameExpression);
                    result = yield read.evaluate(evalcontext);
                }
                catch (error) {
                    const create = new TSDSCreateExpression(this.storeVariableExpression, this.fieldsExpressions);
                    result = yield create.evaluate(evalcontext);
                }
                return result;
            });
        }
        getExpression() {
            const variable = this.storeVariableExpression.getExpression();
            const storename = this.storenameExpression.getExpression();
            const fields = this.fieldsExpressions
                .map((field) => {
                return field.getExpression();
            })
                .join(',');
            return `{DSReadOrCreate~${variable},${storename},${fields}}`;
        }
    }

    /**
     * Group Builder is the main helper for Tablesmith parsing to hold togehter the context of a single TSGroup
     * that belongs to a table. The helper holds all needed state and stacks of contexts for parsing purpose.
     */
    class TSTableGroupBuilder {
        constructor(tsTable, group) {
            this.tsTable = tsTable;
            this.tsGroup = group;
            this.stack = new Stack();
        }
        /**
         * Adds a new Range to Group starting after last range or 1 if it is the first and going up to given value and
         * sets this Range up as current expressions to add to.
         * @param upper the number donating the new ranges max value.
         */
        addRange(upper) {
            const newRange = this.tsGroup.addRange(upper);
            this.stack.startGroupLine(newRange.getExpressions());
        }
        /**
         * Prepares stack for a Group Call.
         * @param rerollable boolean indicating if call is rerollable or not.
         */
        startGroupCall(rerollable) {
            this.stack.startGroupCall(rerollable);
        }
        /**
         * Adds a MathTerm like +, -, *, /.
         * @param operator of the math term.
         */
        addMathTerm(operator) {
            if (['+', '-'].includes(operator)) {
                this.stack.stackMathSumOperator(operator);
            }
            else if (['d', 'D', '*', '/'].includes(operator)) {
                this.stack.stackMathMultOperator(operator);
            }
            this.stack.stackParameter();
        }
        /**
         * Called by parser if opening bracket has been found in Math Terms.
         */
        openBracket() {
            this.stack.startBracket();
        }
        /**
         * Called by parser if closing bracket for math TSExpression has been found.
         */
        closeBracket() {
            this.createMathMult();
            this.createMathSum();
            const stacked = this.stack.pop();
            this.stack.pushExpressionToLast(new BracketTerm(stacked.popExpressions()));
        }
        /**
         * Called by parser if closing bracket for math TSExpression has been found.
         */
        createMathMult() {
            const stacked = this.stack.peek();
            while (stacked.mathMultSize() > 0) {
                const mathMultSize = stacked.mathMultSize();
                const stackSize = stacked.stackSize();
                const indexA = stackSize - (mathMultSize + 1);
                const indexB = indexA + 1;
                const operator = stacked.shiftMathMultOperator();
                const b = stacked.pullExpressionsAt(indexB);
                const a = stacked.pullExpressionsAt(indexA);
                if (!a || !b)
                    throw Error(`Cannot create TSExpression missing terms got a=${a} b=${b}`);
                stacked.stackAt(indexA);
                stacked.pushExpressionTo(indexA, this.createTerm(operator, a, b));
            }
        }
        /**
         * Called by parser if closing bracket for math TSExpression has been found.
         */
        createMathSum() {
            const stacked = this.stack.peek();
            while (stacked.mathSumSize() > 0) {
                const mathSumSize = stacked.mathSumSize();
                const stackSize = stacked.stackSize();
                const indexA = stackSize - (mathSumSize + 1);
                const indexB = indexA + 1;
                const operator = stacked.shiftMathSumOperator();
                const b = stacked.pullExpressionsAt(indexB);
                const a = stacked.pullExpressionsAt(indexA);
                if (!a || !b)
                    throw Error(`Cannot create TSExpression missing terms got a=${a} b=${b}`);
                stacked.stackAt(indexA);
                stacked.pushExpressionTo(indexA, this.createTerm(operator, a, b));
            }
        }
        createTerm(operator, a, b) {
            switch (operator) {
                case '+':
                    return new PlusTerm(a, b);
                case '-':
                    return new MinusTerm(a, b);
                case '*':
                    return new MultTerm(a, b);
                case '/':
                    return new DivTerm(a, b);
                case 'd':
                case 'D':
                    return new InnerDiceTerm(a, b);
                default:
                    throw Error(`Cannot add math term, unknown operator '${operator}'!`);
            }
        }
        /**
         * Prepares stack for a Variable.
         */
        startVariable(type) {
            // the parser finds the single % and starts a new variable get, before it backtraces -> need to catch this
            if (type == 'get' && this.stack.peek().type != STACK_TYPE$1.VARIABLE_GET)
                this.stack.startVariable(type);
            else if (type == 'set')
                this.stack.startVariable(type);
        }
        /**
         * Starts a new function stack.
         * @param name of the function to start parsing.
         */
        startFunction(name) {
            const normalized = normalizeCase(name);
            this.stack.startFunction(normalized);
        }
        /**
         * Stacks next Parameter.
         */
        stackParameter() {
            this.stack.stackParameter();
        }
        /**
         * Stacks String in current contex.t
         * @param value string to stack.
         */
        stackString(value) {
            this.stack.stackString(value);
        }
        /**
         * Creates GroupCall from stack and its it to expressions.
         */
        createGroupCall() {
            this.addExpression(this.endGroupCall());
        }
        endGroupCall() {
            const stacked = this.stack.pop();
            if (stacked.type != STACK_TYPE$1.GROUP_CALL)
                throw Error(`Cannot create group Call type on stack is '${stacked.type}'`);
            const params = [];
            while (stacked.stackSize() > 1)
                params.push(stacked.popExpressions());
            const tableAndGroup = stacked.popExpressions();
            let modifierTerm = GroupCallModifierTerm.createUnmodified();
            if (stacked.stringSize() == 1) {
                const operator = stacked.popString();
                const modifierExpression = params.pop();
                if (!modifierExpression)
                    throw Error(`Cannot create group Call modifier for operator '${operator}', no Expression provided!`);
                modifierTerm = GroupCallModifierTerm.create(operator, modifierExpression);
            }
            return new TSGroupCallExpression(stacked.rerollable, tableAndGroup, modifierTerm, params.reverse());
        }
        /**
         * Creates Variable Get or Set from stack and adds it to expressions.
         */
        createVariable() {
            this.addExpression(this.endVariable());
        }
        endVariable() {
            const stacked = this.stack.pop();
            let result;
            switch (stacked.type) {
                case STACK_TYPE$1.VARIABLE_GET:
                    result = this.createVariableGet(stacked);
                    break;
                case STACK_TYPE$1.VARIABLE_SET:
                    result = this.createVariableSet(stacked);
                    break;
                default:
                    throw Error(`Stacked item is not a Variable Expression but '${stacked.type}'`);
            }
            return result;
        }
        createVariableGet(stacked) {
            const varNameExpression = stacked.popExpressions();
            this.checkExpressionsNotEmpty(varNameExpression);
            this.checkEmpty(stacked);
            return new TSVariableGetExpression(varNameExpression);
        }
        createVariableSet(stacked) {
            const valueExpression = stacked.popExpressions();
            const operator = stacked.popString();
            const varNameExpression = stacked.popExpressions();
            this.checkEmpty(stacked);
            return new TSVariableSetExpression(varNameExpression, operator, valueExpression);
        }
        /**
         * Creates function on top of stack and adds it to current expressions.
         */
        createFunction() {
            const tsfunction = this.endFunction();
            this.addExpression(tsfunction);
        }
        /**
         * Ends collecting data for a function and creates the Expression for the function.
         * @returns TSExpression for the function on top of stack.
         */
        endFunction() {
            const stacked = this.stack.pop();
            if (stacked.type != STACK_TYPE$1.FUNCTION)
                throw Error(`Stacked item is not a function but '${stacked.type}'`);
            let result;
            switch (stacked.name) {
                case 'Abs':
                    result = new TSMathAbsExpression(stacked.popExpressions());
                    break;
                case 'And':
                    result = this.createLogicalExpression(stacked);
                    break;
                case 'Bold':
                case 'Italic':
                    result = this.createFormatExpression(stacked);
                    break;
                case 'Calc':
                case 'Dice':
                    result = new TSDiceCalcExpression(stacked.name, stacked.popExpressions());
                    break;
                case 'AorAn':
                case 'Cap':
                case 'CapEachWord':
                case 'LCase':
                case 'Length':
                case 'UCase':
                case 'Trim':
                case 'VowelStart':
                    result = new TSTextTransformExpression(stacked.name, stacked.popExpressions());
                    break;
                case 'Count':
                    result = this.createCountExpression(stacked);
                    break;
                case 'Ceil':
                    result = new TSMathCeilExpression(stacked.popExpressions());
                    break;
                case 'CR':
                    stacked.popExpressions();
                    result = new TSNewlineExpression();
                    break;
                case 'Color':
                    result = this.createColorExpression(stacked);
                    break;
                case 'DSCount':
                    result = new TSDSCountExpression(stacked.popExpressions());
                    break;
                case 'DSAdd':
                case 'DSAddNR':
                    result = this.createDSAddExpression(stacked);
                    break;
                case 'DSCalc':
                    result = this.createDSCalcExpression(stacked);
                    break;
                case 'DSCreate':
                    result = this.createDSCreateExpression(stacked);
                    break;
                case 'DSFind':
                    result = this.createDSFindExpression(stacked);
                    break;
                case 'DSGet':
                    result = this.createDSGetExpression(stacked);
                    break;
                case 'DSSet':
                    result = this.createDSSetExpression(stacked);
                    break;
                case 'DSRandomize':
                    result = new TSDSRandomizeExpression(stacked.popExpressions());
                    break;
                case 'DSRemove':
                    result = this.createDSRemoveExpression(stacked);
                    break;
                case 'DSRead':
                case 'DSWrite':
                    result = this.createDSStoreExpression(stacked);
                    break;
                case 'DSReadOrCreate':
                    result = this.createDSReadOrCreateExpression(stacked);
                    break;
                case 'Floor':
                    result = new TSMathFloorExpression(stacked.popExpressions());
                    break;
                case 'Find':
                    result = this.createFindExpression(stacked);
                    break;
                case 'Generate':
                    result = this.createGenerateExpression(stacked);
                    break;
                case 'InputList':
                    result = this.createInputListExpression(stacked);
                    break;
                case 'InputText':
                    result = this.createInputTextExpression(stacked);
                    break;
                case 'IsNumber':
                    result = this.createIsNumberExpression(stacked);
                    break;
                case 'If':
                case 'IIf':
                    result = this.createIfExpression(stacked);
                    break;
                case 'LastRoll':
                    result = this.createLastRollExpression(stacked);
                    break;
                case 'Char':
                case 'Left':
                case 'Right':
                    result = this.createLeftRightExpression(stacked);
                    break;
                case 'Line':
                    result = this.createLineExpression(stacked);
                    break;
                case 'Lockout':
                    result = this.createGroupLockExpression(stacked);
                    break;
                case 'Loop':
                    result = this.createLoopExpression(stacked);
                    break;
                case 'Min':
                    result = this.createMathMinMax(stacked);
                    break;
                case 'MinVal':
                    result = this.createGroupRangeValueExpression(stacked);
                    break;
                case 'Max':
                    result = this.createMathMinMax(stacked);
                    break;
                case 'MaxVal':
                    result = this.createGroupRangeValueExpression(stacked);
                    break;
                case 'Mid':
                    result = this.createMidExpression(stacked);
                    break;
                case 'Mod':
                    result = this.createMathMod(stacked);
                    break;
                case 'Msg':
                    result = this.createMsgExpression(stacked);
                    break;
                case 'Note':
                    result = this.createNoteExpression(stacked);
                    break;
                case 'Or':
                    result = this.createLogicalExpression(stacked);
                    break;
                case 'CommaReplace':
                case 'Replace':
                    result = this.createReplaceExpression(stacked);
                    break;
                case 'Reset':
                    result = this.createResetExpression(stacked);
                    break;
                case 'Param':
                    result = this.createParamExpression(stacked);
                    break;
                case 'Picture':
                    result = new TSPictureExpression(stacked.popExpressions());
                    break;
                case 'Power':
                    result = this.createMathPower(stacked);
                    break;
                case 'Round':
                    result = this.createMathRound(stacked);
                    break;
                case 'Trunc':
                    result = new TSMathTruncExpression(stacked.popExpressions());
                    break;
                case 'Select':
                    result = this.createSelectExpression(stacked);
                    break;
                case 'Split':
                    result = this.createSplitExpression(stacked);
                    break;
                case 'Sqrt':
                    result = new TSMathSqrtExpression(stacked.popExpressions());
                    break;
                case 'Status':
                    result = new TSStatusExpression(stacked.popExpressions());
                    break;
                case 'Unlock':
                    result = this.createGroupLockExpression(stacked);
                    break;
                case 'While':
                    result = this.createWhileExpression(stacked);
                    break;
                case 'Xor':
                    result = this.createLogicalExpression(stacked);
                    break;
                default:
                    throw Error(`Expression Factory for function '${stacked.name}' not defined!`);
            }
            this.checkEmpty(stacked);
            return result;
        }
        createFormatExpression(data) {
            const result = data.popExpressions();
            return new TSFormatExpression(data.name, result);
        }
        createColorExpression(data) {
            const text = data.popExpressions();
            const color = data.popExpressions();
            return new TSColorExpression(color, text);
        }
        createCountExpression(data) {
            const expression = data.popExpressions();
            return new TSGroupCountExpression(this.tsTable.name, expression);
        }
        createDSAddExpression(data) {
            if (data.stackSize() % 2 === 0)
                throw Error(`Missing values for DSAdd, if key provided value must be given`);
            const fields = [];
            while (data.stackSize() > 1) {
                const value = data.popExpressions();
                const field = data.popExpressions();
                fields.push(new DSFieldExpression(field, value));
            }
            const storeVariableExpression = data.popExpressions();
            return new TSDSAddExpression(data.name, storeVariableExpression, fields.reverse());
        }
        createDSCalcExpression(data) {
            const fieldExpression = data.popExpressions();
            const operationExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSCalcExpression(storeVariableExpression, operationExpression, fieldExpression);
        }
        createDSSetExpression(data) {
            if (data.stackSize() % 2 === 1)
                throw Error(`Missing values for DSSet, if key provided value must be given`);
            const fields = [];
            while (data.stackSize() > 2) {
                const value = data.popExpressions();
                const field = data.popExpressions();
                fields.push(new DSFieldExpression(field, value));
            }
            const indexExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSSetExpression(data.name, storeVariableExpression, fields.reverse(), indexExpression);
        }
        createDSReadOrCreateExpression(data) {
            if (data.stackSize() % 2 === 1)
                throw Error(`Missing default values for DSReadOrCreate!`);
            const fields = [];
            while (data.stackSize() > 2) {
                const defaultvalue = data.popExpressions();
                const field = data.popExpressions();
                fields.push(new DSFieldExpression(field, defaultvalue));
            }
            const storenameExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSReadOrCreateExpression(storeVariableExpression, storenameExpression, fields.reverse());
        }
        createDSCreateExpression(data) {
            if (data.stackSize() % 2 === 0)
                throw Error(`Missing default values for DSCreate!`);
            const fields = [];
            while (data.stackSize() > 1) {
                const defaultvalue = data.popExpressions();
                const field = data.popExpressions();
                fields.push(new DSFieldExpression(field, defaultvalue));
            }
            const storeVariableExpression = data.popExpressions();
            return new TSDSCreateExpression(storeVariableExpression, fields.reverse());
        }
        createDSFindExpression(data) {
            if (data.stackSize() < 3)
                throw Error(`Missing finder expressions for DSFind!`);
            const fields = [];
            while (data.stackSize() > 2) {
                const defaultvalue = data.popExpressions();
                const operator = data.popString();
                const field = data.popExpressions();
                fields.push(new DSFieldCompareExpression(field, operator, defaultvalue));
            }
            const startIndexExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSFindExpression(storeVariableExpression, startIndexExpression, fields.reverse());
        }
        createDSGetExpression(data) {
            const fieldNameExpression = data.popExpressions();
            const indexExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSGetExpression(storeVariableExpression, indexExpression, fieldNameExpression);
        }
        createDSRemoveExpression(data) {
            const indexExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSRemoveExpression(data.name, storeVariableExpression, indexExpression);
        }
        createDSStoreExpression(data) {
            const storenameExpression = data.popExpressions();
            const storeVariableExpression = data.popExpressions();
            return new TSDSStoreExpression(data.name, storeVariableExpression, storenameExpression);
        }
        createFindExpression(data) {
            const textExpression = data.popExpressions();
            const searchExpression = data.popExpressions();
            const indexExpression = data.popExpressions();
            return new TSFindExpression(indexExpression, searchExpression, textExpression);
        }
        createGenerateExpression(data) {
            const groupCallExpression = data.popExpressions();
            const textExpression = data.popExpressions();
            const typeExpression = data.popExpressions();
            return new TSGenerateExpression(typeExpression, textExpression, groupCallExpression);
        }
        createIfExpression(data) {
            const falseVal = data.stackSize() == 4 ? data.popExpressions() : new TSExpressions();
            const trueVal = data.popExpressions();
            const ifExpression2 = data.popExpressions();
            const ifExpression1 = data.popExpressions();
            const operator = data.popString();
            const booleanComparision = new BooleanComparison(ifExpression1, operator, ifExpression2);
            return new TSIfExpression(data.name, booleanComparision, trueVal, falseVal);
        }
        createInputListExpression(data) {
            const options = [];
            if (data.stackSize() < 3)
                throw Error('Cannot create InputList missing Parameters!');
            while (data.stackSize() > 2) {
                const option = data.popExpressions();
                options.push(option);
            }
            options.reverse();
            const promptExpression = data.popExpressions();
            const defaultValueExpression = data.popExpressions();
            return new TSInputListExpression(defaultValueExpression, promptExpression, options);
        }
        createInputTextExpression(data) {
            const prompt = data.popExpressions();
            const defaultValue = data.popExpressions();
            return new TSInputTextExpression(defaultValue, prompt);
        }
        createNoteExpression(data) {
            const text = data.popExpressions();
            return new TSNoteExpression(text);
        }
        createIsNumberExpression(data) {
            const expression = data.popExpressions();
            return new TSIsNumberExpression(expression);
        }
        createMsgExpression(data) {
            const expression = data.popExpressions();
            return new TSMsgExpression(expression);
        }
        createLastRollExpression(data) {
            data.popExpressions();
            return new TSLastRollExpression();
        }
        createLeftRightExpression(data) {
            const text = data.popExpressions();
            const number = data.popExpressions();
            return new TSLeftRightExpression(data.name, number, text);
        }
        createMidExpression(data) {
            const text = data.popExpressions();
            const start = data.popExpressions();
            const length = data.popExpressions();
            return new TSMidExpression(length, start, text);
        }
        createLineExpression(data) {
            const width = data.popExpressions();
            const align = data.popExpressions();
            return new TSLineExpression(align, width);
        }
        createLogicalExpression(data) {
            const comparisons = [];
            while (data.stackSize() > 0) {
                const ifExpression2 = data.popExpressions();
                const ifExpression1 = data.popExpressions();
                const operator = data.popString();
                const comparison = new BooleanComparison(ifExpression1, operator, ifExpression2);
                comparisons.push(comparison);
            }
            comparisons.reverse();
            return new TSLogicalExpression(data.name, comparisons);
        }
        createLoopExpression(data) {
            const block = data.popExpressions();
            const counterExpression = data.popExpressions();
            return new TSLoopExpression(counterExpression, block);
        }
        createGroupLockExpression(data) {
            const parameters = [];
            if (data.stackSize() < 2)
                throw Error('Cannot create Lockout missing parameters!');
            while (data.stackSize() > 1) {
                const param = data.popExpressions();
                parameters.push(param);
            }
            parameters.reverse();
            const groupExpression = data.popExpressions();
            return new TSGroupLockExpression(data.name, this.tsTable.getName(), groupExpression, parameters);
        }
        createGroupRangeValueExpression(data) {
            const param = data.popExpressions();
            const groupExpression = data.popExpressions();
            return new TSGroupRangeValueExpression(data.name, this.tsTable.getName(), groupExpression, param);
        }
        createMathMinMax(data) {
            const values = [];
            while (data.stackSize() > 0) {
                values.push(data.popExpressions());
            }
            values.reverse();
            let result;
            switch (data.name) {
                case 'Min':
                    result = new TSMathMinExpression(values);
                    break;
                case 'Max':
                    result = new TSMathMaxExpression(values);
                    break;
                default:
                    throw Error(`Cannot create math Min or Max unknown function name '${data.name}'`);
            }
            return result;
        }
        createMathMod(data) {
            const divisor = data.popExpressions();
            const param = data.popExpressions();
            return new TSMathModExpression(param, divisor);
        }
        createMathRound(data) {
            const param = data.popExpressions();
            const places = data.popExpressions();
            return new TSMathRoundExpression(param, places);
        }
        createMathPower(data) {
            const power = data.popExpressions();
            const param = data.popExpressions();
            return new TSMathPowerExpression(param, power);
        }
        createParamExpression(data) {
            const index = data.popExpressions();
            const variable = data.popExpressions();
            return new TSParamExpression(variable, index, this.tsTable.parameters);
        }
        createReplaceExpression(data) {
            const textExpression = data.popExpressions();
            const replaceExpression = data.popExpressions();
            const searchExpression = data.popExpressions();
            return new TSReplaceExpression(data.name, searchExpression, replaceExpression, textExpression);
        }
        createResetExpression(data) {
            const expression = data.popExpressions();
            return new TSGroupResetExpression(this.tsTable.name, expression);
        }
        createSelectExpression(data) {
            // 1 depth for select + 2 for each key/value pair + 1 if default -> default is even
            let defaultValue = new TSExpressions();
            if (data.stackSize() % 2 == 0) {
                defaultValue = data.popExpressions();
            }
            const tuples = [];
            while (data.stackSize() > 2) {
                const value = data.popExpressions();
                const key = data.popExpressions();
                tuples.push(new SelectTuple(key, value));
            }
            tuples.reverse();
            const selector = data.popExpressions();
            return new TSSelectExpression(selector, tuples, defaultValue);
        }
        createSplitExpression(data) {
            const vars = [];
            if (data.stackSize() < 3)
                throw Error('Cannot create Split missing Parameters!');
            while (data.stackSize() > 2) {
                const variable = data.popExpressions();
                vars.push(variable);
            }
            vars.reverse();
            const separatorExpression = data.popExpressions();
            const splitVariableExpressoin = data.popExpressions();
            return new TSSplitExpression(splitVariableExpressoin, separatorExpression, vars);
        }
        createWhileExpression(data) {
            const block = data.popExpressions();
            let checkExpression;
            // number of stacked states can be 2 for a boolean comparison or 1 for a TS Expressions evaluated without comparison
            if (data.stackSize() == 2) {
                const ifExpression2 = data.popExpressions();
                const ifExpression1 = data.popExpressions();
                const operator = data.popString();
                checkExpression = new BooleanComparison(ifExpression1, operator, ifExpression2);
            }
            else {
                checkExpression = data.popExpressions();
            }
            return new TSWhileExpression(checkExpression, block);
        }
        /**
         * Checks if given expressions contain any data, if not throws exception.
         * @param expressions to check to contain any data.
         */
        checkExpressionsNotEmpty(expressions) {
            if (expressions.size() == 0)
                throw Error(`Expressions empty, but should not!`);
        }
        /**
         * Checks if all parsed data was used, if not throws exception.
         * @param data to check that it is empty meaning that no unused data was parsed.
         */
        checkEmpty(data) {
            if (!data.isEmpty())
                throw Error(`Expression data for ${data.name} retrieved, still data left: '${data.summary()}'`);
        }
        /**
         * Adds expression to currently setup expressions, that can be a Range or a before or after part.
         * @param expression to add to this group.
         */
        addExpression(expression) {
            expression.setGroup(this.tsGroup);
            this.stack.pushExpressionToLast(expression);
        }
        /**
         * Helper setting up the current expressions to add to the before expressions of the group.
         */
        addBefore() {
            this.stack.startGroupLine(this.tsGroup.before);
        }
        /**
         * Helper setting up the current expressions to add to the after expressions of the group.
         */
        addAfter() {
            this.stack.startGroupLine(this.tsGroup.after);
        }
        /**
         * Sets the operator used in boolean comparison.
         * @param operator to set for comparison.
         */
        setBooleanComparisonOperator(operator) {
            this.stack.stackParameter();
            this.stack.stackString(operator);
        }
    }

    /**
     * Factory used by the Peggy Parser to create the in memory representaion of a Tablesmith Table file.
     */
    class TSParserFactory {
        constructor(table) {
            this.table = table;
        }
        /**
         * Declares a variale in the currently parsed table with optional default value.
         * @param variablename to add to the table.
         * @param value default value to initialize the variable with.
         */
        declareVariable(variablename, value) {
            this.table.declareVariable(variablename, value);
        }
        /**
         * Declares a variale in the currently parsed table with optional default value.
         * @param variablename to add to the table.
         * @param value default value to initialize the variable with.
         */
        declareParameter(variablename, defaultValue, prompt, multiList, options) {
            const param = new TableParameter(variablename, defaultValue, prompt, multiList, options);
            this.table.declareParameter(param);
        }
        /**
         * Adds empty Group with given name to table and sets it to the currently parsed group.
         * @param name of new group, must be unique or throws.
         * @param rangeAsProbabilty should the range values be interpreted as a probability distribution, or as fixed ranges.
         * @param nonRepeating should results on this group be only be drawn once, in multiply evaluatios.
         */
        addGroup(name, rangeAsProbabilty, nonRepeating) {
            const group = this.table.addGroup(name, rangeAsProbabilty, nonRepeating);
            this.groupBuilder = new TSTableGroupBuilder(this.table, group);
        }
        /**
         * Adds a new Range to Group starting after last range or 1 if it is the first and going up to given value and
         * sets this Range up as current expressions to add to.
         * @param upper the number donating the new ranges max value.
         */
        addRange(upper) {
            if (!this.groupBuilder)
                throw Error(`Cannot add Range without prior defined Group!`);
            this.groupBuilder.addRange(upper);
        }
        /**
         * Setup builder to add before expressions to the current group.
         */
        addBefore() {
            if (!this.groupBuilder)
                throw Error(`Cannot add Before Expressions without prior defined Group!`);
            this.groupBuilder.addBefore();
        }
        /**
         * Setup builder to add after expressions to the current group.
         */
        addAfter() {
            if (!this.groupBuilder)
                throw Error(`Cannot add Before Expressions without prior defined Group!`);
            this.groupBuilder.addAfter();
        }
        /**
         * Creates a new Group Call Expression that takes a defined GroupCallModifier into account.
         * @param rerollable boolean indicating if this group call has the rerollable tag set '~'.
         */
        startGroupCall(rerollable) {
            if (!this.groupBuilder)
                throw Error(`Cannot create Expression without defined Group!`);
            this.groupBuilder.startGroupCall(rerollable);
        }
        /**
         * Creates a new Group Call Expression that takes a defined GroupCallModifier into account.
         * @param table to create a Group call for, may be undefined, then this table is used.
         * @param group to call.
         */
        createGroupCall() {
            if (!this.groupBuilder)
                throw Error(`Cannot create Expression without defined Group!`);
            this.groupBuilder.createGroupCall();
        }
        /**
         * Starts a variable Assignment.
         */
        startVariable(type) {
            if (!this.groupBuilder)
                throw Error(`Cannot start variable without defined Group!`);
            this.groupBuilder.startVariable(type);
        }
        /**
         * Creates a variable Assignment.
         */
        createVariable() {
            if (!this.groupBuilder)
                throw Error(`Cannot create variable without defined Group!`);
            this.groupBuilder.createVariable();
        }
        /**
         * Starts TS Function Expression for name.
         * @param name of function to start.
         */
        startFunction(name) {
            if (!this.groupBuilder)
                throw Error(`Cannot start function '${name}' expression, no Group set!`);
            this.groupBuilder.startFunction(name);
        }
        /**
         * Adds a MathTerm like +, -, *, /, ^.
         * @param operator of the math term.
         */
        addMathTerm(operator) {
            if (!this.groupBuilder)
                throw Error(`Cannot add math term for '${operator}', no Group set!`);
            this.groupBuilder.addMathTerm(operator);
        }
        /**
         * Creates math term for mult and div and dice 'd'.
         */
        createMathMult() {
            if (!this.groupBuilder)
                throw Error(`Cannot create math mult, no Group set!`);
            this.groupBuilder.createMathMult();
        }
        /**
         * Creates math term for plus and minus.
         * @param operator of the math term.
         */
        createMathSum() {
            if (!this.groupBuilder)
                throw Error(`Cannot create math sum, no Group set!`);
            this.groupBuilder.createMathSum();
        }
        /**
         * Called by parser if opening bracket has been found in Math Terms.
         */
        openBracket() {
            if (!this.groupBuilder)
                throw Error(`Cannot open bracket function, no Group set!`);
            this.groupBuilder.openBracket();
        }
        /**
         * Called by parser if closing bracket for math TSExpression has been found.
         */
        closeBracket() {
            if (!this.groupBuilder)
                throw Error(`Cannot close bracket function, no Group set!`);
            this.groupBuilder.closeBracket();
        }
        /**
         * Creates and adds TS Function Expression that is on top of stack.
         */
        createFunction() {
            if (!this.groupBuilder)
                throw Error(`Cannot create function, no Group set!`);
            this.groupBuilder.createFunction();
        }
        /**
         * Sets the operator used in boolean expression comparison for if, and, or etc.
         * @param operator to set for boolean expression.
         */
        setBooleanComparisonOperator(operator) {
            if (!this.groupBuilder)
                throw Error(`Cannot add If Operator, no Group set!`);
            this.groupBuilder.setBooleanComparisonOperator(operator);
        }
        /**
         * Creates a new TSExpression for given text.
         * @param text to create simple TSExpression for.
         */
        createText(text) {
            if (!this.groupBuilder)
                throw Error(`Cannot create Expression without defined Group!`);
            this.groupBuilder.addExpression(new TSTextExpression(text));
        }
        /**
         * Stacks next Parameter for Group Lock expression.
         */
        stackParameter() {
            if (!this.groupBuilder)
                throw Error(`Cannot stack parameter without defined Group!`);
            this.groupBuilder.stackParameter();
        }
        /**
         * Stacks given string in current context.
         */
        stackString(value) {
            if (!this.groupBuilder)
                throw Error(`Cannot stack string '${value}' without defined Group!`);
            this.groupBuilder.stackString(value);
        }
        /**
         * The current call and parse stack for easier error handling.
         * @returns string a human readable stack representation.
         */
        getStackRepresentationForError() {
            var _a;
            return JSON.stringify((_a = this.groupBuilder) === null || _a === void 0 ? void 0 : _a.stack, null, 1);
        }
    }

    /* eslint-disable prefer-const */
    /* eslint-disable @typescript-eslint/no-unused-vars */
    /* eslint-disable @typescript-eslint/no-explicit-any */
    /**
     * Simple helper parsing Text to base 10 int.
     * @returns number parsed int.
     */
    function toInt(text) {
      return Number.parseInt(text, 10);
    }


    function peg$subclass$1(child, parent) {
      function C() { this.constructor = child; }
      C.prototype = parent.prototype;
      child.prototype = new C();
    }

    function peg$SyntaxError$1(message, expected, found, location) {
      var self = Error.call(this, message);
      if (Object.setPrototypeOf) {
        Object.setPrototypeOf(self, peg$SyntaxError$1.prototype);
      }
      self.expected = expected;
      self.found = found;
      self.location = location;
      self.name = "SyntaxError";
      return self;
    }

    peg$subclass$1(peg$SyntaxError$1, Error);

    function peg$padEnd$1(str, targetLength, padString) {
      padString = padString || " ";
      if (str.length > targetLength) { return str; }
      targetLength -= str.length;
      padString += padString.repeat(targetLength);
      return str + padString.slice(0, targetLength);
    }

    peg$SyntaxError$1.prototype.format = function(sources) {
      var str = "Error: " + this.message;
      if (this.location) {
        var src = null;
        var k;
        for (k = 0; k < sources.length; k++) {
          if (sources[k].source === this.location.source) {
            src = sources[k].text.split(/\r\n|\n|\r/g);
            break;
          }
        }
        var s = this.location.start;
        var loc = this.location.source + ":" + s.line + ":" + s.column;
        if (src) {
          var e = this.location.end;
          var filler = peg$padEnd$1("", s.line.toString().length);
          var line = src[s.line - 1];
          var last = s.line === e.line ? e.column : line.length + 1;
          str += "\n --> " + loc + "\n"
              + filler + " |\n"
              + s.line + " | " + line + "\n"
              + filler + " | " + peg$padEnd$1("", s.column - 1)
              + peg$padEnd$1("", last - s.column, "^");
        } else {
          str += "\n at " + loc;
        }
      }
      return str;
    };

    peg$SyntaxError$1.buildMessage = function(expected, found) {
      var DESCRIBE_EXPECTATION_FNS = {
        literal: function(expectation) {
          return "\"" + literalEscape(expectation.text) + "\"";
        },

        class: function(expectation) {
          var escapedParts = expectation.parts.map(function(part) {
            return Array.isArray(part)
              ? classEscape(part[0]) + "-" + classEscape(part[1])
              : classEscape(part);
          });

          return "[" + (expectation.inverted ? "^" : "") + escapedParts + "]";
        },

        any: function() {
          return "any character";
        },

        end: function() {
          return "end of input";
        },

        other: function(expectation) {
          return expectation.description;
        }
      };

      function hex(ch) {
        return ch.charCodeAt(0).toString(16).toUpperCase();
      }

      function literalEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/"/g,  "\\\"")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function classEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/\]/g, "\\]")
          .replace(/\^/g, "\\^")
          .replace(/-/g,  "\\-")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function describeExpectation(expectation) {
        return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
      }

      function describeExpected(expected) {
        var descriptions = expected.map(describeExpectation);
        var i, j;

        descriptions.sort();

        if (descriptions.length > 0) {
          for (i = 1, j = 1; i < descriptions.length; i++) {
            if (descriptions[i - 1] !== descriptions[i]) {
              descriptions[j] = descriptions[i];
              j++;
            }
          }
          descriptions.length = j;
        }

        switch (descriptions.length) {
          case 1:
            return descriptions[0];

          case 2:
            return descriptions[0] + " or " + descriptions[1];

          default:
            return descriptions.slice(0, -1).join(", ")
              + ", or "
              + descriptions[descriptions.length - 1];
        }
      }

      function describeFound(found) {
        return found ? "\"" + literalEscape(found) + "\"" : "end of input";
      }

      return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
    };

    function peg$parse$1(input, options) {
      options = options !== undefined ? options : {};

      var peg$FAILED = {};
      var peg$source = options.grammarSource;

      var peg$startRuleFunctions = { Table: peg$parseTable };
      var peg$startRuleFunction = peg$parseTable;

      var peg$c0 = "/";
      var peg$c1 = "%";
      var peg$c2 = "%,";
      var peg$c3 = "@";
      var peg$c4 = "*";
      var peg$c5 = ",";
      var peg$c6 = "!";
      var peg$c7 = "-";
      var peg$c8 = "<";
      var peg$c9 = ">";
      var peg$c10 = "|";
      var peg$c11 = "]";
      var peg$c12 = "[";
      var peg$c13 = "~";
      var peg$c14 = ")";
      var peg$c15 = "(";
      var peg$c16 = "}";
      var peg$c17 = "{";
      var peg$c18 = "dsfind";
      var peg$c19 = "split";
      var peg$c20 = "while";
      var peg$c21 = "loop";
      var peg$c22 = "select";
      var peg$c23 = "or";
      var peg$c24 = "and";
      var peg$c25 = "xor";
      var peg$c26 = "if";
      var peg$c27 = "iif";
      var peg$c28 = "!=";
      var peg$c29 = "<=";
      var peg$c30 = ">=";
      var peg$c31 = "?";
      var peg$c32 = ":";
      var peg$c33 = "cr";
      var peg$c34 = "lastroll";
      var peg$c35 = "aoran";
      var peg$c36 = "bold";
      var peg$c37 = "capeachword";
      var peg$c38 = "cap";
      var peg$c39 = "count";
      var peg$c40 = "dscount";
      var peg$c41 = "dsrandomize";
      var peg$c42 = "isnumber";
      var peg$c43 = "italic";
      var peg$c44 = "lcase";
      var peg$c45 = "length";
      var peg$c46 = "msg";
      var peg$c47 = "note";
      var peg$c48 = "picture";
      var peg$c49 = "reset";
      var peg$c50 = "status";
      var peg$c51 = "trim";
      var peg$c52 = "ucase";
      var peg$c53 = "vowelstart";
      var peg$c54 = "char";
      var peg$c55 = "color";
      var peg$c56 = "dsread";
      var peg$c57 = "dsremove";
      var peg$c58 = "dswrite";
      var peg$c59 = "inputtext";
      var peg$c60 = "line";
      var peg$c61 = "left";
      var peg$c62 = "param";
      var peg$c63 = "right";
      var peg$c64 = "commareplace";
      var peg$c65 = "dscalc";
      var peg$c66 = "dsget";
      var peg$c67 = "find";
      var peg$c68 = "generate";
      var peg$c69 = "mid";
      var peg$c70 = "replace";
      var peg$c71 = "dsaddnr";
      var peg$c72 = "dsadd";
      var peg$c73 = "dscreate";
      var peg$c74 = "dsreadorcreate";
      var peg$c75 = "dsset";
      var peg$c76 = "inputlist";
      var peg$c77 = "lockout";
      var peg$c78 = "maxval";
      var peg$c79 = "minval";
      var peg$c80 = "unlock";
      var peg$c81 = "dice";
      var peg$c82 = "calc";
      var peg$c83 = "abs";
      var peg$c84 = "ceil";
      var peg$c85 = "floor";
      var peg$c86 = "trunc";
      var peg$c87 = "sqrt";
      var peg$c88 = "round";
      var peg$c89 = "mod";
      var peg$c90 = "min";
      var peg$c91 = "max";
      var peg$c92 = "power";
      var peg$c93 = "+";
      var peg$c94 = "d";
      var peg$c95 = "\"";
      var peg$c96 = "_";
      var peg$c97 = "\n";

      var peg$r0 = /^[:;]/;
      var peg$r1 = /^[,]/;
      var peg$r2 = /^[\-+=*\/\\<>&]/;
      var peg$r3 = /^[=+\-]/;
      var peg$r4 = /^[=<>]/;
      var peg$r5 = /^[,\^]/;
      var peg$r6 = /^[^,\n]/;
      var peg$r7 = /^[^{}[\]%|\/\n]/;
      var peg$r8 = /^[^!=<>,?\/{}[\]%|\n]/;
      var peg$r9 = /^[^\-+\\*&.=<>,?\/(){}[\]%|\n]/;
      var peg$r10 = /^[^\-+\\*&!=<>,?\/(){}[\]%|\n]/;
      var peg$r11 = /^[0-9]/;
      var peg$r12 = /^[^\/{}[\]%|\n]/;
      var peg$r13 = /^[^:\/{}[\]%|\n]/;
      var peg$r14 = /^[^,\/{}[\]%|\n]/;
      var peg$r15 = /^[^\/"{}[\]%|\n]/;
      var peg$r16 = /^[^\^,\/{}[\]%|\n]/;
      var peg$r17 = /^[^,(){}[\]%|\n]/;
      var peg$r19 = /^[a-z0-9 _:]/i;
      var peg$r20 = /^[\n]/;
      var peg$r21 = /^[\t \xA0]/;
      var peg$r22 = /^[#]/;
      var peg$r23 = /^[^\n]/;

      var peg$e0 = peg$literalExpectation("/", false);
      var peg$e1 = peg$literalExpectation("%", false);
      var peg$e2 = peg$literalExpectation("%,", false);
      var peg$e3 = peg$literalExpectation("@", false);
      var peg$e4 = peg$literalExpectation("*", false);
      var peg$e5 = peg$literalExpectation(",", false);
      var peg$e6 = peg$classExpectation([":", ";"], false, false);
      var peg$e7 = peg$literalExpectation("!", false);
      var peg$e8 = peg$literalExpectation("-", false);
      var peg$e9 = peg$classExpectation([","], false, false);
      var peg$e10 = peg$literalExpectation("<", false);
      var peg$e11 = peg$literalExpectation(">", false);
      var peg$e12 = peg$literalExpectation("|", false);
      var peg$e13 = peg$classExpectation(["-", "+", "=", "*", "/", "\\", "<", ">", "&"], false, false);
      var peg$e14 = peg$literalExpectation("]", false);
      var peg$e15 = peg$literalExpectation("[", false);
      var peg$e16 = peg$literalExpectation("~", false);
      var peg$e17 = peg$classExpectation(["=", "+", "-"], false, false);
      var peg$e18 = peg$literalExpectation(")", false);
      var peg$e19 = peg$literalExpectation("(", false);
      var peg$e20 = peg$literalExpectation("}", false);
      var peg$e21 = peg$literalExpectation("{", false);
      var peg$e22 = peg$literalExpectation("DSFind", true);
      var peg$e23 = peg$literalExpectation("Split", true);
      var peg$e24 = peg$literalExpectation("While", true);
      var peg$e25 = peg$literalExpectation("Loop", true);
      var peg$e26 = peg$literalExpectation("Select", true);
      var peg$e27 = peg$literalExpectation("Or", true);
      var peg$e28 = peg$literalExpectation("And", true);
      var peg$e29 = peg$literalExpectation("Xor", true);
      var peg$e30 = peg$literalExpectation("If", true);
      var peg$e31 = peg$literalExpectation("IIf", true);
      var peg$e32 = peg$literalExpectation("!=", false);
      var peg$e33 = peg$literalExpectation("<=", false);
      var peg$e34 = peg$literalExpectation(">=", false);
      var peg$e35 = peg$classExpectation(["=", "<", ">"], false, false);
      var peg$e36 = peg$literalExpectation("?", false);
      var peg$e37 = peg$literalExpectation(":", false);
      var peg$e38 = peg$literalExpectation("CR", true);
      var peg$e39 = peg$literalExpectation("LastRoll", true);
      var peg$e40 = peg$literalExpectation("AorAn", true);
      var peg$e41 = peg$literalExpectation("Bold", true);
      var peg$e42 = peg$literalExpectation("CapEachWord", true);
      var peg$e43 = peg$literalExpectation("Cap", true);
      var peg$e44 = peg$literalExpectation("Count", true);
      var peg$e45 = peg$literalExpectation("DSCount", true);
      var peg$e46 = peg$literalExpectation("DSRandomize", true);
      var peg$e47 = peg$literalExpectation("IsNumber", true);
      var peg$e48 = peg$literalExpectation("Italic", true);
      var peg$e49 = peg$literalExpectation("LCase", true);
      var peg$e50 = peg$literalExpectation("Length", true);
      var peg$e51 = peg$literalExpectation("Msg", true);
      var peg$e52 = peg$literalExpectation("Note", true);
      var peg$e53 = peg$literalExpectation("Picture", true);
      var peg$e54 = peg$literalExpectation("Reset", true);
      var peg$e55 = peg$literalExpectation("Status", true);
      var peg$e56 = peg$literalExpectation("Trim", true);
      var peg$e57 = peg$literalExpectation("UCase", true);
      var peg$e58 = peg$literalExpectation("VowelStart", true);
      var peg$e59 = peg$literalExpectation("Char", true);
      var peg$e60 = peg$literalExpectation("Color", true);
      var peg$e61 = peg$literalExpectation("DSRead", true);
      var peg$e62 = peg$literalExpectation("DSRemove", true);
      var peg$e63 = peg$literalExpectation("DSWrite", true);
      var peg$e64 = peg$literalExpectation("InputText", true);
      var peg$e65 = peg$literalExpectation("Line", true);
      var peg$e66 = peg$literalExpectation("Left", true);
      var peg$e67 = peg$literalExpectation("Param", true);
      var peg$e68 = peg$literalExpectation("Right", true);
      var peg$e69 = peg$literalExpectation("CommaReplace", true);
      var peg$e70 = peg$literalExpectation("DSCalc", true);
      var peg$e71 = peg$literalExpectation("DSGet", true);
      var peg$e72 = peg$literalExpectation("Find", true);
      var peg$e73 = peg$literalExpectation("Generate", true);
      var peg$e74 = peg$literalExpectation("Mid", true);
      var peg$e75 = peg$literalExpectation("Replace", true);
      var peg$e76 = peg$literalExpectation("DSAddNR", true);
      var peg$e77 = peg$literalExpectation("DSAdd", true);
      var peg$e78 = peg$literalExpectation("DSCreate", true);
      var peg$e79 = peg$literalExpectation("DSReadOrCreate", true);
      var peg$e80 = peg$literalExpectation("DSSet", true);
      var peg$e81 = peg$literalExpectation("InputList", true);
      var peg$e82 = peg$literalExpectation("Lockout", true);
      var peg$e83 = peg$literalExpectation("MaxVal", true);
      var peg$e84 = peg$literalExpectation("MinVal", true);
      var peg$e85 = peg$literalExpectation("Unlock", true);
      var peg$e86 = peg$literalExpectation("Dice", true);
      var peg$e87 = peg$literalExpectation("Calc", true);
      var peg$e88 = peg$literalExpectation("Abs", true);
      var peg$e89 = peg$literalExpectation("Ceil", true);
      var peg$e90 = peg$literalExpectation("Floor", true);
      var peg$e91 = peg$literalExpectation("Trunc", true);
      var peg$e92 = peg$literalExpectation("Sqrt", true);
      var peg$e93 = peg$literalExpectation("Round", true);
      var peg$e94 = peg$literalExpectation("Mod", true);
      var peg$e95 = peg$literalExpectation("Min", true);
      var peg$e96 = peg$literalExpectation("Max", true);
      var peg$e97 = peg$literalExpectation("Power", true);
      var peg$e98 = peg$classExpectation([",", "^"], false, false);
      var peg$e99 = peg$literalExpectation("+", false);
      var peg$e100 = peg$literalExpectation("d", true);
      var peg$e101 = peg$classExpectation([",", "\n"], true, false);
      var peg$e102 = peg$classExpectation(["{", "}", "[", "]", "%", "|", "/", "\n"], true, false);
      var peg$e103 = peg$classExpectation(["!", "=", "<", ">", ",", "?", "/", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e104 = peg$classExpectation(["-", "+", "\\", "*", "&", ".", "=", "<", ">", ",", "?", "/", "(", ")", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e105 = peg$classExpectation(["-", "+", "\\", "*", "&", "!", "=", "<", ">", ",", "?", "/", "(", ")", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e106 = peg$classExpectation([["0", "9"]], false, false);
      var peg$e107 = peg$classExpectation(["/", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e108 = peg$classExpectation([":", "/", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e109 = peg$classExpectation([",", "/", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e110 = peg$literalExpectation("\"", false);
      var peg$e111 = peg$classExpectation(["/", "\"", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e112 = peg$classExpectation(["^", ",", "/", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e113 = peg$classExpectation([",", "(", ")", "{", "}", "[", "]", "%", "|", "\n"], true, false);
      var peg$e115 = peg$classExpectation([["a", "z"], ["0", "9"], " ", "_", ":"], false, true);
      var peg$e116 = peg$otherExpectation("Multi Line Whitespace with _");
      var peg$e117 = peg$classExpectation(["\n"], false, false);
      var peg$e118 = peg$literalExpectation("_", false);
      var peg$e119 = peg$otherExpectation("Whitspace");
      var peg$e120 = peg$classExpectation(["\t", " ", "\xA0"], false, false);
      var peg$e121 = peg$literalExpectation("\n", false);
      var peg$e122 = peg$classExpectation(["#"], false, false);
      var peg$e123 = peg$classExpectation(["\n"], true, false);

      var peg$f0 = function(name, value) { errorHandling(() => {
                  options?.pf.declareVariable(name, value);
                }); };
      var peg$f1 = function(multi, name, defVal, prompt, tail) { errorHandling(() => {
                  options?.pf.declareParameter(name, defVal, prompt, multi == '*', tail);
                }); };
      var peg$f2 = function(type, repeat, name) { errorHandling(() => {
                  let rangeAsProbability = type === ';';
                  let nonRepeating = repeat === '!';
                  options?.pf.addGroup(name, rangeAsProbability, nonRepeating);
                }); };
      var peg$f3 = function(up) { errorHandling(() => {
                  options?.pf.addRange(toInt(up));
                }); };
      var peg$f4 = function() { errorHandling(() => {
                  options?.pf.addBefore();
                }); };
      var peg$f5 = function() { errorHandling(() => {
                  options?.pf.addAfter();
                }); };
      var peg$f6 = function() { errorHandling(() => {
                  options?.pf.createVariable();
                }); };
      var peg$f7 = function() { errorHandling(() => {
                  options?.pf.startVariable('get');
                }); };
      var peg$f8 = function() { errorHandling(() => {
                  options?.pf.startVariable('set');
                }); };
      var peg$f9 = function(type) { errorHandling(() => {
                  options?.pf.stackString(type);
                  options?.pf.stackParameter();
                }); };
      var peg$f10 = function() { errorHandling(() => {
                  options?.pf.createGroupCall();
                }); };
      var peg$f11 = function(rerollable) { errorHandling(() => {
                  options?.pf.startGroupCall(rerollable === '~');
                }); };
      var peg$f12 = function(modType) { errorHandling(() => {
                  options?.pf.stackString(modType);
                }); };
      var peg$f13 = function(type) { errorHandling(() => {
                  options?.pf.stackParameter();
                });
                return type; };
      var peg$f14 = function() { errorHandling(() => {
                  options?.pf.stackParameter();
                }); };
      var peg$f15 = function() { errorHandling(() => {
                  options?.pf.createFunction();
                }); };
      var peg$f16 = function(name) { errorHandling(() => {
                  options?.pf.startFunction(name);
                }); };
      var peg$f17 = function(name) { errorHandling(() => {
                  options?.pf.startFunction(name);

                }); };
      var peg$f18 = function(op) { errorHandling(() => {
                  options?.pf.setBooleanComparisonOperator(op);
                }); };
      var peg$f19 = function() { errorHandling(() => { // has only '^' in definition but use both for convenience
                  options?.pf.stackParameter();
                }); };
      var peg$f20 = function() { errorHandling(() => { 
                  options?.pf.createMathSum();
                }); };
      var peg$f21 = function(op) { errorHandling(() => { 
                  options?.pf.addMathTerm(op);
                }); };
      var peg$f22 = function() { errorHandling(() => { 
                  options?.pf.createMathMult();
                }); };
      var peg$f23 = function() { errorHandling(() => {
                  options?.pf.closeBracket();
                }); };
      var peg$f24 = function() { errorHandling(() => {
                  options?.pf.openBracket();
                }); };
      var peg$f25 = function(text) { errorHandling(() => {
                  options?.pf.createText(text);
                }); };
      var peg$f26 = function(text) { return text.join(''); };

      var peg$currPos = 0;
      var peg$savedPos = 0;
      var peg$posDetailsCache = [{ line: 1, column: 1 }];
      var peg$maxFailPos = 0;
      var peg$maxFailExpected = [];
      var peg$silentFails = 0;

      var peg$result;

      if ("startRule" in options) {
        if (!(options.startRule in peg$startRuleFunctions)) {
          throw new Error("Can't start parsing from rule \"" + options.startRule + "\".");
        }

        peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
      }

      function location() {
        return peg$computeLocation(peg$savedPos, peg$currPos);
      }

      function peg$literalExpectation(text, ignoreCase) {
        return { type: "literal", text: text, ignoreCase: ignoreCase };
      }

      function peg$classExpectation(parts, inverted, ignoreCase) {
        return { type: "class", parts: parts, inverted: inverted, ignoreCase: ignoreCase };
      }

      function peg$endExpectation() {
        return { type: "end" };
      }

      function peg$otherExpectation(description) {
        return { type: "other", description: description };
      }

      function peg$computePosDetails(pos) {
        var details = peg$posDetailsCache[pos];
        var p;

        if (details) {
          return details;
        } else {
          p = pos - 1;
          while (!peg$posDetailsCache[p]) {
            p--;
          }

          details = peg$posDetailsCache[p];
          details = {
            line: details.line,
            column: details.column
          };

          while (p < pos) {
            if (input.charCodeAt(p) === 10) {
              details.line++;
              details.column = 1;
            } else {
              details.column++;
            }

            p++;
          }

          peg$posDetailsCache[pos] = details;

          return details;
        }
      }

      function peg$computeLocation(startPos, endPos) {
        var startPosDetails = peg$computePosDetails(startPos);
        var endPosDetails = peg$computePosDetails(endPos);

        return {
          source: peg$source,
          start: {
            offset: startPos,
            line: startPosDetails.line,
            column: startPosDetails.column
          },
          end: {
            offset: endPos,
            line: endPosDetails.line,
            column: endPosDetails.column
          }
        };
      }

      function peg$fail(expected) {
        if (peg$currPos < peg$maxFailPos) { return; }

        if (peg$currPos > peg$maxFailPos) {
          peg$maxFailPos = peg$currPos;
          peg$maxFailExpected = [];
        }

        peg$maxFailExpected.push(expected);
      }

      function peg$buildStructuredError(expected, found, location) {
        return new peg$SyntaxError$1(
          peg$SyntaxError$1.buildMessage(expected, found),
          expected,
          found,
          location
        );
      }

      function peg$parseTable() {
        var s0, s1;

        s0 = [];
        s1 = peg$parseIgnore();
        if (s1 === peg$FAILED) {
          s1 = peg$parseTableContent();
        }
        if (s1 !== peg$FAILED) {
          while (s1 !== peg$FAILED) {
            s0.push(s1);
            s1 = peg$parseIgnore();
            if (s1 === peg$FAILED) {
              s1 = peg$parseTableContent();
            }
          }
        } else {
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseTableContent() {
        var s0;

        s0 = peg$parseVariableDeclaration();
        if (s0 === peg$FAILED) {
          s0 = peg$parseParameterDeclaration();
          if (s0 === peg$FAILED) {
            s0 = peg$parseGroup();
          }
        }

        return s0;
      }

      function peg$parseVariableDeclaration() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 37) {
            s2 = peg$c1;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e1); }
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$parseName();
            if (s3 !== peg$FAILED) {
              if (input.substr(peg$currPos, 2) === peg$c2) {
                s4 = peg$c2;
                peg$currPos += 2;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e2); }
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsePlainText();
                if (s5 === peg$FAILED) {
                  s5 = null;
                }
                peg$savedPos = s0;
                s0 = peg$f0(s3, s5);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseParameterDeclaration() {
        var s0, s1, s2, s3, s4, s6, s7, s9, s10, s11, s13, s15;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 64) {
          s1 = peg$c3;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e3); }
        }
        if (s1 !== peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 42) {
            s3 = peg$c4;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e4); }
          }
          if (s3 !== peg$FAILED) {
            s2 = s3;
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          s3 = peg$parseName();
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 44) {
              s4 = peg$c5;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e5); }
            }
            if (s4 !== peg$FAILED) {
              peg$parse_();
              s6 = peg$parseParamOption();
              if (s6 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 44) {
                  s7 = peg$c5;
                  peg$currPos++;
                } else {
                  s7 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e5); }
                }
                if (s7 !== peg$FAILED) {
                  peg$parse_();
                  s9 = peg$parseParamOption();
                  if (s9 !== peg$FAILED) {
                    s10 = [];
                    s11 = peg$currPos;
                    peg$parse_();
                    if (input.charCodeAt(peg$currPos) === 44) {
                      s13 = peg$c5;
                      peg$currPos++;
                    } else {
                      s13 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e5); }
                    }
                    if (s13 !== peg$FAILED) {
                      peg$parse_();
                      s15 = peg$parseParamOption();
                      if (s15 !== peg$FAILED) {
                        s11 = s15;
                      } else {
                        peg$currPos = s11;
                        s11 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s11;
                      s11 = peg$FAILED;
                    }
                    while (s11 !== peg$FAILED) {
                      s10.push(s11);
                      s11 = peg$currPos;
                      peg$parse_();
                      if (input.charCodeAt(peg$currPos) === 44) {
                        s13 = peg$c5;
                        peg$currPos++;
                      } else {
                        s13 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e5); }
                      }
                      if (s13 !== peg$FAILED) {
                        peg$parse_();
                        s15 = peg$parseParamOption();
                        if (s15 !== peg$FAILED) {
                          s11 = s15;
                        } else {
                          peg$currPos = s11;
                          s11 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s11;
                        s11 = peg$FAILED;
                      }
                    }
                    peg$savedPos = s0;
                    s0 = peg$f1(s2, s3, s6, s9, s10);
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseGroup() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupName();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseGroupContent();
          if (s3 !== peg$FAILED) {
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseGroupContent();
            }
          } else {
            s2 = peg$FAILED;
          }
          if (s2 !== peg$FAILED) {
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseGroupName() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        if (peg$r0.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e6); }
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 33) {
            s2 = peg$c6;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e7); }
          }
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          s3 = peg$parseName();
          if (s3 !== peg$FAILED) {
            s4 = peg$parseLineEnd();
            if (s4 !== peg$FAILED) {
              peg$savedPos = s0;
              s0 = peg$f2(s1, s2, s3);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseGroupContent() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseRangeValue();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseExpression();
          if (s3 !== peg$FAILED) {
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseExpression();
            }
          } else {
            s2 = peg$FAILED;
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$parseLineEnd();
            if (s3 === peg$FAILED) {
              s3 = null;
            }
            s1 = [s1, s2, s3];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseBeforeValue();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseExpression();
            if (s3 !== peg$FAILED) {
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseExpression();
              }
            } else {
              s2 = peg$FAILED;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parseLineEnd();
              if (s3 === peg$FAILED) {
                s3 = null;
              }
              s1 = [s1, s2, s3];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseAfterValue();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseExpression();
              if (s3 !== peg$FAILED) {
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseExpression();
                }
              } else {
                s2 = peg$FAILED;
              }
              if (s2 !== peg$FAILED) {
                s3 = peg$parseLineEnd();
                if (s3 === peg$FAILED) {
                  s3 = null;
                }
                s1 = [s1, s2, s3];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$parseComment();
            }
          }
        }

        return s0;
      }

      function peg$parseRangeValue() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        s2 = peg$parseint();
        if (s2 !== peg$FAILED) {
          s3 = peg$parse__();
          if (input.charCodeAt(peg$currPos) === 45) {
            s4 = peg$c7;
            peg$currPos++;
          } else {
            s4 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e8); }
          }
          if (s4 !== peg$FAILED) {
            s5 = peg$parse__();
            s2 = [s2, s3, s4, s5];
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = null;
        }
        s2 = peg$parseint();
        if (s2 !== peg$FAILED) {
          s3 = peg$parse__();
          if (peg$r1.test(input.charAt(peg$currPos))) {
            s4 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s4 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e9); }
          }
          if (s4 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f3(s2);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseBeforeValue() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 60) {
          s1 = peg$c8;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e10); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f4();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseAfterValue() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 62) {
          s1 = peg$c9;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e11); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f5();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseVariableGet() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseStartVariableGet();
        if (s1 !== peg$FAILED) {
          s2 = peg$parseVariableIdentifier();
          if (s2 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s3 = peg$c1;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s3 !== peg$FAILED) {
              peg$savedPos = s0;
              s0 = peg$f6();
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartVariableGet() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 37) {
            s2 = peg$c1;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e1); }
          }
          if (s2 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f7();
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseVariableSet() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        s1 = peg$parseStartVariableSet();
        if (s1 !== peg$FAILED) {
          s2 = peg$parseVariableIdentifier();
          if (s2 !== peg$FAILED) {
            s3 = peg$parseVariableSetType();
            if (s3 !== peg$FAILED) {
              s4 = peg$parseVariableSetExpressions();
              if (s4 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 124) {
                  s5 = peg$c10;
                  peg$currPos++;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e12); }
                }
                if (s5 !== peg$FAILED) {
                  peg$savedPos = s0;
                  s0 = peg$f6();
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartVariableSet() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 124) {
          s1 = peg$c10;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e12); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f8();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseVariableSetType() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (peg$r2.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e13); }
        }
        if (s2 !== peg$FAILED) {
          s1 = input.substring(s1, peg$currPos);
        } else {
          s1 = s2;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f9(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseGroupCall() {
        var s0, s1, s3, s9, s10;

        s0 = peg$currPos;
        s1 = peg$parseStartGroupCall();
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseGroupIdentifier();
          if (s3 !== peg$FAILED) {
            peg$parse_();
            peg$parseModifier();
            peg$parse_();
            peg$parseCallParameters();
            peg$parse_();
            s9 = peg$currPos;
            peg$silentFails++;
            if (input.charCodeAt(peg$currPos) === 47) {
              s10 = peg$c0;
              peg$currPos++;
            } else {
              s10 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            peg$silentFails--;
            if (s10 === peg$FAILED) {
              s9 = undefined;
            } else {
              peg$currPos = s9;
              s9 = peg$FAILED;
            }
            if (s9 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 93) {
                s10 = peg$c11;
                peg$currPos++;
              } else {
                s10 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e14); }
              }
              if (s10 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f10();
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartGroupCall() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 91) {
            s2 = peg$c12;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e15); }
          }
          if (s2 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 126) {
              s3 = peg$c13;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e16); }
            }
            if (s3 === peg$FAILED) {
              s3 = null;
            }
            peg$savedPos = s0;
            s0 = peg$f11(s3);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseModifier() {
        var s0, s1, s3;

        s0 = peg$currPos;
        s1 = peg$parseModifierType();
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseExpression();
          if (s3 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f12(s1);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseModifierType() {
        var s0, s1;

        s0 = peg$currPos;
        if (peg$r3.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e17); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f13(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseCallParameters() {
        var s0, s1, s2, s3, s4, s5, s6, s7, s8, s9;

        s0 = peg$currPos;
        s1 = peg$parseStartCallParams();
        if (s1 !== peg$FAILED) {
          s2 = peg$parse_();
          s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
          if (s3 !== peg$FAILED) {
            s4 = peg$parse_();
            s5 = [];
            s6 = peg$currPos;
            s7 = peg$parseParamSeparatorComma();
            if (s7 !== peg$FAILED) {
              s8 = peg$parse_();
              s9 = peg$parseExpressionTextNoCommaNorCurlyBraces();
              if (s9 !== peg$FAILED) {
                s7 = [s7, s8, s9];
                s6 = s7;
              } else {
                peg$currPos = s6;
                s6 = peg$FAILED;
              }
            } else {
              peg$currPos = s6;
              s6 = peg$FAILED;
            }
            while (s6 !== peg$FAILED) {
              s5.push(s6);
              s6 = peg$currPos;
              s7 = peg$parseParamSeparatorComma();
              if (s7 !== peg$FAILED) {
                s8 = peg$parse_();
                s9 = peg$parseExpressionTextNoCommaNorCurlyBraces();
                if (s9 !== peg$FAILED) {
                  s7 = [s7, s8, s9];
                  s6 = s7;
                } else {
                  peg$currPos = s6;
                  s6 = peg$FAILED;
                }
              } else {
                peg$currPos = s6;
                s6 = peg$FAILED;
              }
            }
            s6 = peg$parse_();
            if (input.charCodeAt(peg$currPos) === 41) {
              s7 = peg$c14;
              peg$currPos++;
            } else {
              s7 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e18); }
            }
            if (s7 !== peg$FAILED) {
              s1 = [s1, s2, s3, s4, s5, s6, s7];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartCallParams() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 40) {
          s1 = peg$c15;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e19); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f14();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseTsFunction() {
        var s0, s1, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19;

        s0 = peg$parseTSMathFunction();
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseIfSlash();
          if (s1 !== peg$FAILED) {
            peg$parse_();
            s3 = peg$parseBooleanExpression();
            if (s3 !== peg$FAILED) {
              s4 = peg$parse_();
              s5 = peg$parseIfQuestionmark();
              if (s5 !== peg$FAILED) {
                s6 = peg$parse_();
                s7 = peg$parseIfExpressionTextSlash();
                if (s7 !== peg$FAILED) {
                  s8 = peg$parse_();
                  s9 = peg$currPos;
                  s10 = peg$parseIfSlashSeparator();
                  if (s10 !== peg$FAILED) {
                    s11 = peg$parse_();
                    s12 = peg$parseIfExpressionTextSlash();
                    if (s12 === peg$FAILED) {
                      s12 = null;
                    }
                    s13 = peg$parse_();
                    s10 = [s10, s11, s12, s13];
                    s9 = s10;
                  } else {
                    peg$currPos = s9;
                    s9 = peg$FAILED;
                  }
                  if (s9 === peg$FAILED) {
                    s9 = null;
                  }
                  s10 = peg$currPos;
                  peg$silentFails++;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s11 = peg$c0;
                    peg$currPos++;
                  } else {
                    s11 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  peg$silentFails--;
                  if (s11 === peg$FAILED) {
                    s10 = undefined;
                  } else {
                    peg$currPos = s10;
                    s10 = peg$FAILED;
                  }
                  if (s10 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s11 = peg$c16;
                      peg$currPos++;
                    } else {
                      s11 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s11 !== peg$FAILED) {
                      peg$savedPos = s0;
                      s0 = peg$f15();
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseIfColon();
            if (s1 !== peg$FAILED) {
              peg$parse_();
              s3 = peg$parseBooleanExpression();
              if (s3 !== peg$FAILED) {
                s4 = peg$parse_();
                s5 = peg$parseIfQuestionmark();
                if (s5 !== peg$FAILED) {
                  s6 = peg$parse_();
                  s7 = peg$parseIfExpressionTextColon();
                  if (s7 !== peg$FAILED) {
                    s8 = peg$parse_();
                    s9 = peg$currPos;
                    s10 = peg$parseIfColonSeparator();
                    if (s10 !== peg$FAILED) {
                      s11 = peg$parse_();
                      s12 = peg$parseIfExpressionTextColon();
                      if (s12 === peg$FAILED) {
                        s12 = null;
                      }
                      s13 = peg$parse_();
                      s10 = [s10, s11, s12, s13];
                      s9 = s10;
                    } else {
                      peg$currPos = s9;
                      s9 = peg$FAILED;
                    }
                    if (s9 === peg$FAILED) {
                      s9 = null;
                    }
                    s10 = peg$currPos;
                    peg$silentFails++;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s11 = peg$c0;
                      peg$currPos++;
                    } else {
                      s11 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    peg$silentFails--;
                    if (s11 === peg$FAILED) {
                      s10 = undefined;
                    } else {
                      peg$currPos = s10;
                      s10 = peg$FAILED;
                    }
                    if (s10 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 125) {
                        s11 = peg$c16;
                        peg$currPos++;
                      } else {
                        s11 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e20); }
                      }
                      if (s11 !== peg$FAILED) {
                        peg$savedPos = s0;
                        s0 = peg$f15();
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseWhileStart();
              if (s1 !== peg$FAILED) {
                peg$parse_();
                s3 = peg$parseWhileExpression();
                if (s3 !== peg$FAILED) {
                  s4 = peg$parse_();
                  s5 = peg$parseParamSeparatorComma();
                  if (s5 !== peg$FAILED) {
                    s6 = peg$parse_();
                    s7 = peg$parseExpression();
                    if (s7 !== peg$FAILED) {
                      s8 = peg$parse_();
                      s9 = peg$currPos;
                      peg$silentFails++;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s10 = peg$c0;
                        peg$currPos++;
                      } else {
                        s10 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      peg$silentFails--;
                      if (s10 === peg$FAILED) {
                        s9 = undefined;
                      } else {
                        peg$currPos = s9;
                        s9 = peg$FAILED;
                      }
                      if (s9 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s10 = peg$c16;
                          peg$currPos++;
                        } else {
                          s10 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s10 !== peg$FAILED) {
                          peg$savedPos = s0;
                          s0 = peg$f15();
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseLoopStart();
                if (s1 !== peg$FAILED) {
                  peg$parse_();
                  s3 = peg$parseIfExpressionPart();
                  if (s3 !== peg$FAILED) {
                    s4 = peg$parse_();
                    s5 = peg$parseParamSeparatorComma();
                    if (s5 !== peg$FAILED) {
                      s6 = peg$parse_();
                      s7 = peg$parseExpression();
                      if (s7 !== peg$FAILED) {
                        s8 = peg$parse_();
                        s9 = peg$currPos;
                        peg$silentFails++;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s10 = peg$c0;
                          peg$currPos++;
                        } else {
                          s10 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        peg$silentFails--;
                        if (s10 === peg$FAILED) {
                          s9 = undefined;
                        } else {
                          peg$currPos = s9;
                          s9 = peg$FAILED;
                        }
                        if (s9 !== peg$FAILED) {
                          if (input.charCodeAt(peg$currPos) === 125) {
                            s10 = peg$c16;
                            peg$currPos++;
                          } else {
                            s10 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e20); }
                          }
                          if (s10 !== peg$FAILED) {
                            peg$savedPos = s0;
                            s0 = peg$f15();
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
                if (s0 === peg$FAILED) {
                  s0 = peg$currPos;
                  s1 = peg$parseSelectStart();
                  if (s1 !== peg$FAILED) {
                    peg$parse_();
                    s3 = peg$parseIfExpressionPart();
                    if (s3 !== peg$FAILED) {
                      s4 = peg$parse_();
                      s5 = [];
                      s6 = peg$currPos;
                      s7 = peg$parseParamSeparatorComma();
                      if (s7 !== peg$FAILED) {
                        s8 = peg$parse_();
                        s9 = peg$parseExpressionTextNoComma();
                        if (s9 !== peg$FAILED) {
                          s10 = peg$parse_();
                          s7 = [s7, s8, s9, s10];
                          s6 = s7;
                        } else {
                          peg$currPos = s6;
                          s6 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s6;
                        s6 = peg$FAILED;
                      }
                      if (s6 !== peg$FAILED) {
                        while (s6 !== peg$FAILED) {
                          s5.push(s6);
                          s6 = peg$currPos;
                          s7 = peg$parseParamSeparatorComma();
                          if (s7 !== peg$FAILED) {
                            s8 = peg$parse_();
                            s9 = peg$parseExpressionTextNoComma();
                            if (s9 !== peg$FAILED) {
                              s10 = peg$parse_();
                              s7 = [s7, s8, s9, s10];
                              s6 = s7;
                            } else {
                              peg$currPos = s6;
                              s6 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s6;
                            s6 = peg$FAILED;
                          }
                        }
                      } else {
                        s5 = peg$FAILED;
                      }
                      if (s5 !== peg$FAILED) {
                        s6 = peg$parseExpressionTextNoComma();
                        if (s6 === peg$FAILED) {
                          s6 = null;
                        }
                        s7 = peg$parse_();
                        s8 = peg$currPos;
                        peg$silentFails++;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s9 = peg$c0;
                          peg$currPos++;
                        } else {
                          s9 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        peg$silentFails--;
                        if (s9 === peg$FAILED) {
                          s8 = undefined;
                        } else {
                          peg$currPos = s8;
                          s8 = peg$FAILED;
                        }
                        if (s8 !== peg$FAILED) {
                          if (input.charCodeAt(peg$currPos) === 125) {
                            s9 = peg$c16;
                            peg$currPos++;
                          } else {
                            s9 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e20); }
                          }
                          if (s9 !== peg$FAILED) {
                            peg$savedPos = s0;
                            s0 = peg$f15();
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                  if (s0 === peg$FAILED) {
                    s0 = peg$currPos;
                    s1 = peg$parseStartLogicalExpression();
                    if (s1 !== peg$FAILED) {
                      peg$parse_();
                      s3 = peg$parseBooleanExpression();
                      if (s3 !== peg$FAILED) {
                        s4 = [];
                        s5 = peg$currPos;
                        s6 = peg$parse_();
                        s7 = peg$parseParamSeparatorComma();
                        if (s7 !== peg$FAILED) {
                          s8 = peg$parse_();
                          s9 = peg$parseBooleanExpression();
                          if (s9 !== peg$FAILED) {
                            s6 = [s6, s7, s8, s9];
                            s5 = s6;
                          } else {
                            peg$currPos = s5;
                            s5 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s5;
                          s5 = peg$FAILED;
                        }
                        if (s5 !== peg$FAILED) {
                          while (s5 !== peg$FAILED) {
                            s4.push(s5);
                            s5 = peg$currPos;
                            s6 = peg$parse_();
                            s7 = peg$parseParamSeparatorComma();
                            if (s7 !== peg$FAILED) {
                              s8 = peg$parse_();
                              s9 = peg$parseBooleanExpression();
                              if (s9 !== peg$FAILED) {
                                s6 = [s6, s7, s8, s9];
                                s5 = s6;
                              } else {
                                peg$currPos = s5;
                                s5 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s5;
                              s5 = peg$FAILED;
                            }
                          }
                        } else {
                          s4 = peg$FAILED;
                        }
                        if (s4 !== peg$FAILED) {
                          s5 = peg$parse_();
                          s6 = peg$currPos;
                          peg$silentFails++;
                          if (input.charCodeAt(peg$currPos) === 47) {
                            s7 = peg$c0;
                            peg$currPos++;
                          } else {
                            s7 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e0); }
                          }
                          peg$silentFails--;
                          if (s7 === peg$FAILED) {
                            s6 = undefined;
                          } else {
                            peg$currPos = s6;
                            s6 = peg$FAILED;
                          }
                          if (s6 !== peg$FAILED) {
                            if (input.charCodeAt(peg$currPos) === 125) {
                              s7 = peg$c16;
                              peg$currPos++;
                            } else {
                              s7 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e20); }
                            }
                            if (s7 !== peg$FAILED) {
                              peg$savedPos = s0;
                              s0 = peg$f15();
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                    if (s0 === peg$FAILED) {
                      s0 = peg$currPos;
                      s1 = peg$parseFunctionsZeroParams();
                      if (s1 !== peg$FAILED) {
                        peg$parse_();
                        s3 = peg$currPos;
                        peg$silentFails++;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s4 = peg$c0;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        peg$silentFails--;
                        if (s4 === peg$FAILED) {
                          s3 = undefined;
                        } else {
                          peg$currPos = s3;
                          s3 = peg$FAILED;
                        }
                        if (s3 !== peg$FAILED) {
                          if (input.charCodeAt(peg$currPos) === 125) {
                            s4 = peg$c16;
                            peg$currPos++;
                          } else {
                            s4 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e20); }
                          }
                          if (s4 !== peg$FAILED) {
                            peg$savedPos = s0;
                            s0 = peg$f15();
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                      if (s0 === peg$FAILED) {
                        s0 = peg$currPos;
                        s1 = peg$parseFunctionsOneParam();
                        if (s1 !== peg$FAILED) {
                          peg$parse_();
                          s3 = peg$parseExpression();
                          if (s3 !== peg$FAILED) {
                            s4 = peg$parse_();
                            s5 = peg$currPos;
                            peg$silentFails++;
                            if (input.charCodeAt(peg$currPos) === 47) {
                              s6 = peg$c0;
                              peg$currPos++;
                            } else {
                              s6 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e0); }
                            }
                            peg$silentFails--;
                            if (s6 === peg$FAILED) {
                              s5 = undefined;
                            } else {
                              peg$currPos = s5;
                              s5 = peg$FAILED;
                            }
                            if (s5 !== peg$FAILED) {
                              if (input.charCodeAt(peg$currPos) === 125) {
                                s6 = peg$c16;
                                peg$currPos++;
                              } else {
                                s6 = peg$FAILED;
                                if (peg$silentFails === 0) { peg$fail(peg$e20); }
                              }
                              if (s6 !== peg$FAILED) {
                                peg$savedPos = s0;
                                s0 = peg$f15();
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                        if (s0 === peg$FAILED) {
                          s0 = peg$currPos;
                          s1 = peg$parseFunctionsTwoParams();
                          if (s1 !== peg$FAILED) {
                            peg$parse_();
                            s3 = peg$parseExpressionTextNoComma();
                            if (s3 !== peg$FAILED) {
                              s4 = peg$parse_();
                              s5 = peg$parseParamSeparatorComma();
                              if (s5 !== peg$FAILED) {
                                s6 = peg$parse_();
                                s7 = peg$parseExpressionTextNoComma();
                                if (s7 !== peg$FAILED) {
                                  s8 = peg$parse_();
                                  s9 = peg$currPos;
                                  peg$silentFails++;
                                  if (input.charCodeAt(peg$currPos) === 47) {
                                    s10 = peg$c0;
                                    peg$currPos++;
                                  } else {
                                    s10 = peg$FAILED;
                                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                                  }
                                  peg$silentFails--;
                                  if (s10 === peg$FAILED) {
                                    s9 = undefined;
                                  } else {
                                    peg$currPos = s9;
                                    s9 = peg$FAILED;
                                  }
                                  if (s9 !== peg$FAILED) {
                                    if (input.charCodeAt(peg$currPos) === 125) {
                                      s10 = peg$c16;
                                      peg$currPos++;
                                    } else {
                                      s10 = peg$FAILED;
                                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                                    }
                                    if (s10 !== peg$FAILED) {
                                      peg$savedPos = s0;
                                      s0 = peg$f15();
                                    } else {
                                      peg$currPos = s0;
                                      s0 = peg$FAILED;
                                    }
                                  } else {
                                    peg$currPos = s0;
                                    s0 = peg$FAILED;
                                  }
                                } else {
                                  peg$currPos = s0;
                                  s0 = peg$FAILED;
                                }
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                          if (s0 === peg$FAILED) {
                            s0 = peg$currPos;
                            s1 = peg$parseFunctionsThreeParams();
                            if (s1 !== peg$FAILED) {
                              peg$parse_();
                              s3 = peg$parseExpressionTextNoComma();
                              if (s3 !== peg$FAILED) {
                                s4 = peg$parse_();
                                s5 = peg$parseParamSeparatorComma();
                                if (s5 !== peg$FAILED) {
                                  s6 = peg$parse_();
                                  s7 = peg$parseExpressionTextNoComma();
                                  if (s7 !== peg$FAILED) {
                                    s8 = peg$parse_();
                                    s9 = peg$parseParamSeparatorComma();
                                    if (s9 !== peg$FAILED) {
                                      s10 = peg$parse_();
                                      s11 = peg$parseExpression();
                                      if (s11 !== peg$FAILED) {
                                        s12 = peg$parse_();
                                        s13 = peg$currPos;
                                        peg$silentFails++;
                                        if (input.charCodeAt(peg$currPos) === 47) {
                                          s14 = peg$c0;
                                          peg$currPos++;
                                        } else {
                                          s14 = peg$FAILED;
                                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                                        }
                                        peg$silentFails--;
                                        if (s14 === peg$FAILED) {
                                          s13 = undefined;
                                        } else {
                                          peg$currPos = s13;
                                          s13 = peg$FAILED;
                                        }
                                        if (s13 !== peg$FAILED) {
                                          if (input.charCodeAt(peg$currPos) === 125) {
                                            s14 = peg$c16;
                                            peg$currPos++;
                                          } else {
                                            s14 = peg$FAILED;
                                            if (peg$silentFails === 0) { peg$fail(peg$e20); }
                                          }
                                          if (s14 !== peg$FAILED) {
                                            peg$savedPos = s0;
                                            s0 = peg$f15();
                                          } else {
                                            peg$currPos = s0;
                                            s0 = peg$FAILED;
                                          }
                                        } else {
                                          peg$currPos = s0;
                                          s0 = peg$FAILED;
                                        }
                                      } else {
                                        peg$currPos = s0;
                                        s0 = peg$FAILED;
                                      }
                                    } else {
                                      peg$currPos = s0;
                                      s0 = peg$FAILED;
                                    }
                                  } else {
                                    peg$currPos = s0;
                                    s0 = peg$FAILED;
                                  }
                                } else {
                                  peg$currPos = s0;
                                  s0 = peg$FAILED;
                                }
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                            if (s0 === peg$FAILED) {
                              s0 = peg$currPos;
                              s1 = peg$parseFunctionsManyParams();
                              if (s1 !== peg$FAILED) {
                                peg$parse_();
                                s3 = peg$parseExpressionTextNoComma();
                                if (s3 !== peg$FAILED) {
                                  s4 = peg$parse_();
                                  s5 = [];
                                  s6 = peg$parseGroupLockParameter();
                                  if (s6 !== peg$FAILED) {
                                    while (s6 !== peg$FAILED) {
                                      s5.push(s6);
                                      s6 = peg$parseGroupLockParameter();
                                    }
                                  } else {
                                    s5 = peg$FAILED;
                                  }
                                  if (s5 !== peg$FAILED) {
                                    s6 = peg$currPos;
                                    peg$silentFails++;
                                    if (input.charCodeAt(peg$currPos) === 47) {
                                      s7 = peg$c0;
                                      peg$currPos++;
                                    } else {
                                      s7 = peg$FAILED;
                                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                                    }
                                    peg$silentFails--;
                                    if (s7 === peg$FAILED) {
                                      s6 = undefined;
                                    } else {
                                      peg$currPos = s6;
                                      s6 = peg$FAILED;
                                    }
                                    if (s6 !== peg$FAILED) {
                                      if (input.charCodeAt(peg$currPos) === 125) {
                                        s7 = peg$c16;
                                        peg$currPos++;
                                      } else {
                                        s7 = peg$FAILED;
                                        if (peg$silentFails === 0) { peg$fail(peg$e20); }
                                      }
                                      if (s7 !== peg$FAILED) {
                                        peg$savedPos = s0;
                                        s0 = peg$f15();
                                      } else {
                                        peg$currPos = s0;
                                        s0 = peg$FAILED;
                                      }
                                    } else {
                                      peg$currPos = s0;
                                      s0 = peg$FAILED;
                                    }
                                  } else {
                                    peg$currPos = s0;
                                    s0 = peg$FAILED;
                                  }
                                } else {
                                  peg$currPos = s0;
                                  s0 = peg$FAILED;
                                }
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                              if (s0 === peg$FAILED) {
                                s0 = peg$currPos;
                                s1 = peg$parseSplitStart();
                                if (s1 !== peg$FAILED) {
                                  peg$parse_();
                                  s3 = peg$parseExpressionTextNoComma();
                                  if (s3 !== peg$FAILED) {
                                    s4 = peg$parse_();
                                    s5 = peg$parseParamSeparatorComma();
                                    if (s5 !== peg$FAILED) {
                                      s6 = peg$parse_();
                                      s7 = peg$parseExpressionTextQuotation();
                                      if (s7 !== peg$FAILED) {
                                        s8 = peg$parse_();
                                        s9 = [];
                                        s10 = peg$parseGroupLockParameter();
                                        if (s10 !== peg$FAILED) {
                                          while (s10 !== peg$FAILED) {
                                            s9.push(s10);
                                            s10 = peg$parseGroupLockParameter();
                                          }
                                        } else {
                                          s9 = peg$FAILED;
                                        }
                                        if (s9 !== peg$FAILED) {
                                          s10 = peg$currPos;
                                          peg$silentFails++;
                                          if (input.charCodeAt(peg$currPos) === 47) {
                                            s11 = peg$c0;
                                            peg$currPos++;
                                          } else {
                                            s11 = peg$FAILED;
                                            if (peg$silentFails === 0) { peg$fail(peg$e0); }
                                          }
                                          peg$silentFails--;
                                          if (s11 === peg$FAILED) {
                                            s10 = undefined;
                                          } else {
                                            peg$currPos = s10;
                                            s10 = peg$FAILED;
                                          }
                                          if (s10 !== peg$FAILED) {
                                            if (input.charCodeAt(peg$currPos) === 125) {
                                              s11 = peg$c16;
                                              peg$currPos++;
                                            } else {
                                              s11 = peg$FAILED;
                                              if (peg$silentFails === 0) { peg$fail(peg$e20); }
                                            }
                                            if (s11 !== peg$FAILED) {
                                              peg$savedPos = s0;
                                              s0 = peg$f15();
                                            } else {
                                              peg$currPos = s0;
                                              s0 = peg$FAILED;
                                            }
                                          } else {
                                            peg$currPos = s0;
                                            s0 = peg$FAILED;
                                          }
                                        } else {
                                          peg$currPos = s0;
                                          s0 = peg$FAILED;
                                        }
                                      } else {
                                        peg$currPos = s0;
                                        s0 = peg$FAILED;
                                      }
                                    } else {
                                      peg$currPos = s0;
                                      s0 = peg$FAILED;
                                    }
                                  } else {
                                    peg$currPos = s0;
                                    s0 = peg$FAILED;
                                  }
                                } else {
                                  peg$currPos = s0;
                                  s0 = peg$FAILED;
                                }
                                if (s0 === peg$FAILED) {
                                  s0 = peg$currPos;
                                  s1 = peg$parseDSFindStart();
                                  if (s1 !== peg$FAILED) {
                                    peg$parse_();
                                    s3 = peg$parseExpressionTextNoComma();
                                    if (s3 !== peg$FAILED) {
                                      s4 = peg$parse_();
                                      s5 = peg$parseParamSeparatorComma();
                                      if (s5 !== peg$FAILED) {
                                        s6 = peg$parse_();
                                        s7 = peg$parseExpressionTextNoComma();
                                        if (s7 !== peg$FAILED) {
                                          s8 = peg$parse_();
                                          s9 = peg$parseParamSeparatorComma();
                                          if (s9 !== peg$FAILED) {
                                            s10 = peg$parse_();
                                            s11 = peg$parseBooleanExpression();
                                            if (s11 !== peg$FAILED) {
                                              s12 = peg$parse_();
                                              s13 = [];
                                              s14 = peg$currPos;
                                              s15 = peg$parse_();
                                              s16 = peg$parseParamSeparatorComma();
                                              if (s16 !== peg$FAILED) {
                                                s17 = peg$parse_();
                                                s18 = peg$parseBooleanExpression();
                                                if (s18 !== peg$FAILED) {
                                                  s19 = peg$parse_();
                                                  s15 = [s15, s16, s17, s18, s19];
                                                  s14 = s15;
                                                } else {
                                                  peg$currPos = s14;
                                                  s14 = peg$FAILED;
                                                }
                                              } else {
                                                peg$currPos = s14;
                                                s14 = peg$FAILED;
                                              }
                                              while (s14 !== peg$FAILED) {
                                                s13.push(s14);
                                                s14 = peg$currPos;
                                                s15 = peg$parse_();
                                                s16 = peg$parseParamSeparatorComma();
                                                if (s16 !== peg$FAILED) {
                                                  s17 = peg$parse_();
                                                  s18 = peg$parseBooleanExpression();
                                                  if (s18 !== peg$FAILED) {
                                                    s19 = peg$parse_();
                                                    s15 = [s15, s16, s17, s18, s19];
                                                    s14 = s15;
                                                  } else {
                                                    peg$currPos = s14;
                                                    s14 = peg$FAILED;
                                                  }
                                                } else {
                                                  peg$currPos = s14;
                                                  s14 = peg$FAILED;
                                                }
                                              }
                                              s14 = peg$currPos;
                                              peg$silentFails++;
                                              if (input.charCodeAt(peg$currPos) === 47) {
                                                s15 = peg$c0;
                                                peg$currPos++;
                                              } else {
                                                s15 = peg$FAILED;
                                                if (peg$silentFails === 0) { peg$fail(peg$e0); }
                                              }
                                              peg$silentFails--;
                                              if (s15 === peg$FAILED) {
                                                s14 = undefined;
                                              } else {
                                                peg$currPos = s14;
                                                s14 = peg$FAILED;
                                              }
                                              if (s14 !== peg$FAILED) {
                                                if (input.charCodeAt(peg$currPos) === 125) {
                                                  s15 = peg$c16;
                                                  peg$currPos++;
                                                } else {
                                                  s15 = peg$FAILED;
                                                  if (peg$silentFails === 0) { peg$fail(peg$e20); }
                                                }
                                                if (s15 !== peg$FAILED) {
                                                  peg$savedPos = s0;
                                                  s0 = peg$f15();
                                                } else {
                                                  peg$currPos = s0;
                                                  s0 = peg$FAILED;
                                                }
                                              } else {
                                                peg$currPos = s0;
                                                s0 = peg$FAILED;
                                              }
                                            } else {
                                              peg$currPos = s0;
                                              s0 = peg$FAILED;
                                            }
                                          } else {
                                            peg$currPos = s0;
                                            s0 = peg$FAILED;
                                          }
                                        } else {
                                          peg$currPos = s0;
                                          s0 = peg$FAILED;
                                        }
                                      } else {
                                        peg$currPos = s0;
                                        s0 = peg$FAILED;
                                      }
                                    } else {
                                      peg$currPos = s0;
                                      s0 = peg$FAILED;
                                    }
                                  } else {
                                    peg$currPos = s0;
                                    s0 = peg$FAILED;
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseDSFindStart() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 6).toLowerCase() === peg$c18) {
              s3 = input.substr(peg$currPos, 6);
              peg$currPos += 6;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e22); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseSplitStart() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 5).toLowerCase() === peg$c19) {
              s3 = input.substr(peg$currPos, 5);
              peg$currPos += 5;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e23); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseWhileStart() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 5).toLowerCase() === peg$c20) {
              s3 = input.substr(peg$currPos, 5);
              peg$currPos += 5;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e24); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseWhileExpression() {
        var s0, s1, s2, s3, s4, s5, s6;

        s0 = peg$currPos;
        s1 = peg$parseIfExpressionPart();
        if (s1 !== peg$FAILED) {
          s2 = peg$currPos;
          s3 = peg$parse_();
          s4 = peg$parseBooleanOperator();
          if (s4 !== peg$FAILED) {
            s5 = peg$parse_();
            s6 = peg$parseIfExpressionPart();
            if (s6 !== peg$FAILED) {
              s3 = [s3, s4, s5, s6];
              s2 = s3;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseLoopStart() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            if (input.substr(peg$currPos, 4).toLowerCase() === peg$c21) {
              s4 = input.substr(peg$currPos, 4);
              peg$currPos += 4;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e25); }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseSelectStart() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            if (input.substr(peg$currPos, 6).toLowerCase() === peg$c22) {
              s4 = input.substr(peg$currPos, 6);
              peg$currPos += 6;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e26); }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartLogicalExpression() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$currPos;
            if (input.substr(peg$currPos, 2).toLowerCase() === peg$c23) {
              s4 = input.substr(peg$currPos, 2);
              peg$currPos += 2;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e27); }
            }
            if (s4 !== peg$FAILED) {
              s3 = s4;
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            if (s3 === peg$FAILED) {
              s3 = peg$currPos;
              if (input.substr(peg$currPos, 3).toLowerCase() === peg$c24) {
                s4 = input.substr(peg$currPos, 3);
                peg$currPos += 3;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e28); }
              }
              if (s4 !== peg$FAILED) {
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
              if (s3 === peg$FAILED) {
                s3 = peg$currPos;
                if (input.substr(peg$currPos, 3).toLowerCase() === peg$c25) {
                  s4 = input.substr(peg$currPos, 3);
                  peg$currPos += 3;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e29); }
                }
                if (s4 !== peg$FAILED) {
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseIfSlash() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 2).toLowerCase() === peg$c26) {
              s3 = input.substr(peg$currPos, 2);
              peg$currPos += 2;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e30); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseIfColon() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 3).toLowerCase() === peg$c27) {
              s3 = input.substr(peg$currPos, 3);
              peg$currPos += 3;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e31); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s4 = peg$c13;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s4 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f17(s3);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseBooleanOperator() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.substr(peg$currPos, 2) === peg$c28) {
          s2 = peg$c28;
          peg$currPos += 2;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e32); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.substr(peg$currPos, 2) === peg$c29) {
            s2 = peg$c29;
            peg$currPos += 2;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e33); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            if (input.substr(peg$currPos, 2) === peg$c30) {
              s2 = peg$c30;
              peg$currPos += 2;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e34); }
            }
            if (s2 !== peg$FAILED) {
              s1 = s2;
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
            if (s1 === peg$FAILED) {
              s1 = peg$currPos;
              if (peg$r4.test(input.charAt(peg$currPos))) {
                s2 = input.charAt(peg$currPos);
                peg$currPos++;
              } else {
                s2 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e35); }
              }
              if (s2 !== peg$FAILED) {
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            }
          }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f18(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseIfQuestionmark() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 63) {
          s1 = peg$c31;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e36); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f14();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseIfSlashSeparator() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 47) {
          s1 = peg$c0;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f14();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseIfColonSeparator() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 58) {
          s1 = peg$c32;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e37); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f14();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseExpression() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        s1 = peg$parse_();
        s2 = peg$parseGroupCall();
        if (s2 !== peg$FAILED) {
          s3 = peg$parseValue();
          if (s3 === peg$FAILED) {
            s3 = null;
          }
          s4 = [];
          s5 = peg$parseExpression();
          while (s5 !== peg$FAILED) {
            s4.push(s5);
            s5 = peg$parseExpression();
          }
          s1 = [s1, s2, s3, s4];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parse_();
          s2 = peg$parseTsFunction();
          if (s2 !== peg$FAILED) {
            s3 = peg$parseValue();
            if (s3 === peg$FAILED) {
              s3 = null;
            }
            s4 = [];
            s5 = peg$parseExpression();
            while (s5 !== peg$FAILED) {
              s4.push(s5);
              s5 = peg$parseExpression();
            }
            s1 = [s1, s2, s3, s4];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parse_();
            s2 = peg$parseVariableGet();
            if (s2 !== peg$FAILED) {
              s3 = peg$parseValue();
              if (s3 === peg$FAILED) {
                s3 = null;
              }
              s4 = [];
              s5 = peg$parseExpression();
              while (s5 !== peg$FAILED) {
                s4.push(s5);
                s5 = peg$parseExpression();
              }
              s1 = [s1, s2, s3, s4];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parse_();
              s2 = peg$parseVariableSet();
              if (s2 !== peg$FAILED) {
                s3 = peg$parseValue();
                if (s3 === peg$FAILED) {
                  s3 = null;
                }
                s4 = [];
                s5 = peg$parseExpression();
                while (s5 !== peg$FAILED) {
                  s4.push(s5);
                  s5 = peg$parseExpression();
                }
                s1 = [s1, s2, s3, s4];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parse_();
                s2 = peg$parseValue();
                if (s2 !== peg$FAILED) {
                  s3 = [];
                  s4 = peg$parseExpression();
                  while (s4 !== peg$FAILED) {
                    s3.push(s4);
                    s4 = peg$parseExpression();
                  }
                  s1 = [s1, s2, s3];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseVariableSetExpressions() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseVariableSetExpressions();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseVariableSetExpressions();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseVariableSetExpressions();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseVariableSetExpressions();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseVariableSetExpressions();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseVariableSetExpressions();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseValue();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseVariableSetExpressions();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseVariableSetExpressions();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            }
          }
        }

        return s0;
      }

      function peg$parseBooleanExpression() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        s1 = peg$parseIfExpressionPart();
        if (s1 !== peg$FAILED) {
          s2 = peg$parse_();
          s3 = peg$parseBooleanOperator();
          if (s3 !== peg$FAILED) {
            s4 = peg$parse_();
            s5 = peg$parseIfExpressionPart();
            if (s5 !== peg$FAILED) {
              s1 = [s1, s2, s3, s4, s5];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseIfExpressionPart() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseIfExpressionPart();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseIfExpressionPart();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseIfExpressionPart();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseIfExpressionPart();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseIfExpressionPart();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseIfExpressionPart();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseIfExpressionPart();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseIfExpressionPart();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueIfPart();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseIfExpressionPart();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseIfExpressionPart();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseGroupIdentifier() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseGroupIdentifier();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseGroupIdentifier();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseGroupIdentifier();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseGroupIdentifier();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseGroupIdentifier();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseGroupIdentifier();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseGroupIdentifier();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseGroupIdentifier();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueGroupIdentifier();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseGroupIdentifier();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseGroupIdentifier();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseVariableIdentifier() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseVariableIdentifier();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseVariableIdentifier();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseVariableIdentifier();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseVariableIdentifier();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseValueVariableIdentifier();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseVariableIdentifier();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseVariableIdentifier();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          }
        }

        return s0;
      }

      function peg$parseIfExpressionTextSlash() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseIfExpressionTextSlash();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseIfExpressionTextSlash();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseIfExpressionTextSlash();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseIfExpressionTextSlash();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseIfExpressionTextSlash();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseIfExpressionTextSlash();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseIfExpressionTextSlash();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseIfExpressionTextSlash();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueIfSlash();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseIfExpressionTextSlash();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseIfExpressionTextSlash();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseIfExpressionTextColon() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseIfExpressionTextColon();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseIfExpressionTextColon();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseIfExpressionTextColon();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseIfExpressionTextColon();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseIfExpressionTextColon();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseIfExpressionTextColon();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseIfExpressionTextColon();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseIfExpressionTextColon();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueIfColon();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseIfExpressionTextColon();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseIfExpressionTextColon();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseExpressionTextNoComma() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseExpressionTextNoComma();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseExpressionTextNoComma();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseExpressionTextNoComma();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseExpressionTextNoComma();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseExpressionTextNoComma();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseExpressionTextNoComma();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseExpressionTextNoComma();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseExpressionTextNoComma();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueNoComma();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseExpressionTextNoComma();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseExpressionTextNoComma();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseExpressionTextQuotation() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseExpressionTextQuotation();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseExpressionTextQuotation();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseExpressionTextQuotation();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseExpressionTextQuotation();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseExpressionTextQuotation();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseExpressionTextQuotation();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseExpressionTextQuotation();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseExpressionTextQuotation();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueQuotation();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseExpressionTextQuotation();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseExpressionTextQuotation();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseExpressionTextNoCommaNorCurlyBraces() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseGroupCall();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parseTsFunction();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
            }
            s1 = [s1, s2];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parseVariableGet();
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
              }
              s1 = [s1, s2];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parseVariableSet();
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
                }
                s1 = [s1, s2];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                s1 = peg$parseValueNoCommaNorCurlyBraces();
                if (s1 !== peg$FAILED) {
                  s2 = [];
                  s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
                  while (s3 !== peg$FAILED) {
                    s2.push(s3);
                    s3 = peg$parseExpressionTextNoCommaNorCurlyBraces();
                  }
                  s1 = [s1, s2];
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parseFunctionsZeroParams() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 2).toLowerCase() === peg$c33) {
              s5 = input.substr(peg$currPos, 2);
              peg$currPos += 2;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e38); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 8).toLowerCase() === peg$c34) {
                s5 = input.substr(peg$currPos, 8);
                peg$currPos += 8;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e39); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseFunctionsOneParam() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 5).toLowerCase() === peg$c35) {
              s5 = input.substr(peg$currPos, 5);
              peg$currPos += 5;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e40); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 4).toLowerCase() === peg$c36) {
                s5 = input.substr(peg$currPos, 4);
                peg$currPos += 4;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e41); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
              if (s4 === peg$FAILED) {
                s4 = peg$currPos;
                if (input.substr(peg$currPos, 11).toLowerCase() === peg$c37) {
                  s5 = input.substr(peg$currPos, 11);
                  peg$currPos += 11;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e42); }
                }
                if (s5 !== peg$FAILED) {
                  s4 = s5;
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
                if (s4 === peg$FAILED) {
                  s4 = peg$currPos;
                  if (input.substr(peg$currPos, 3).toLowerCase() === peg$c38) {
                    s5 = input.substr(peg$currPos, 3);
                    peg$currPos += 3;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e43); }
                  }
                  if (s5 !== peg$FAILED) {
                    s4 = s5;
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 === peg$FAILED) {
                    s4 = peg$currPos;
                    if (input.substr(peg$currPos, 5).toLowerCase() === peg$c39) {
                      s5 = input.substr(peg$currPos, 5);
                      peg$currPos += 5;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e44); }
                    }
                    if (s5 !== peg$FAILED) {
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                    if (s4 === peg$FAILED) {
                      s4 = peg$currPos;
                      if (input.substr(peg$currPos, 7).toLowerCase() === peg$c40) {
                        s5 = input.substr(peg$currPos, 7);
                        peg$currPos += 7;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e45); }
                      }
                      if (s5 !== peg$FAILED) {
                        s4 = s5;
                      } else {
                        peg$currPos = s4;
                        s4 = peg$FAILED;
                      }
                      if (s4 === peg$FAILED) {
                        s4 = peg$currPos;
                        if (input.substr(peg$currPos, 11).toLowerCase() === peg$c41) {
                          s5 = input.substr(peg$currPos, 11);
                          peg$currPos += 11;
                        } else {
                          s5 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e46); }
                        }
                        if (s5 !== peg$FAILED) {
                          s4 = s5;
                        } else {
                          peg$currPos = s4;
                          s4 = peg$FAILED;
                        }
                        if (s4 === peg$FAILED) {
                          s4 = peg$currPos;
                          if (input.substr(peg$currPos, 8).toLowerCase() === peg$c42) {
                            s5 = input.substr(peg$currPos, 8);
                            peg$currPos += 8;
                          } else {
                            s5 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e47); }
                          }
                          if (s5 !== peg$FAILED) {
                            s4 = s5;
                          } else {
                            peg$currPos = s4;
                            s4 = peg$FAILED;
                          }
                          if (s4 === peg$FAILED) {
                            s4 = peg$currPos;
                            if (input.substr(peg$currPos, 6).toLowerCase() === peg$c43) {
                              s5 = input.substr(peg$currPos, 6);
                              peg$currPos += 6;
                            } else {
                              s5 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e48); }
                            }
                            if (s5 !== peg$FAILED) {
                              s4 = s5;
                            } else {
                              peg$currPos = s4;
                              s4 = peg$FAILED;
                            }
                            if (s4 === peg$FAILED) {
                              s4 = peg$currPos;
                              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c44) {
                                s5 = input.substr(peg$currPos, 5);
                                peg$currPos += 5;
                              } else {
                                s5 = peg$FAILED;
                                if (peg$silentFails === 0) { peg$fail(peg$e49); }
                              }
                              if (s5 !== peg$FAILED) {
                                s4 = s5;
                              } else {
                                peg$currPos = s4;
                                s4 = peg$FAILED;
                              }
                              if (s4 === peg$FAILED) {
                                s4 = peg$currPos;
                                if (input.substr(peg$currPos, 6).toLowerCase() === peg$c45) {
                                  s5 = input.substr(peg$currPos, 6);
                                  peg$currPos += 6;
                                } else {
                                  s5 = peg$FAILED;
                                  if (peg$silentFails === 0) { peg$fail(peg$e50); }
                                }
                                if (s5 !== peg$FAILED) {
                                  s4 = s5;
                                } else {
                                  peg$currPos = s4;
                                  s4 = peg$FAILED;
                                }
                                if (s4 === peg$FAILED) {
                                  s4 = peg$currPos;
                                  if (input.substr(peg$currPos, 3).toLowerCase() === peg$c46) {
                                    s5 = input.substr(peg$currPos, 3);
                                    peg$currPos += 3;
                                  } else {
                                    s5 = peg$FAILED;
                                    if (peg$silentFails === 0) { peg$fail(peg$e51); }
                                  }
                                  if (s5 !== peg$FAILED) {
                                    s4 = s5;
                                  } else {
                                    peg$currPos = s4;
                                    s4 = peg$FAILED;
                                  }
                                  if (s4 === peg$FAILED) {
                                    s4 = peg$currPos;
                                    if (input.substr(peg$currPos, 4).toLowerCase() === peg$c47) {
                                      s5 = input.substr(peg$currPos, 4);
                                      peg$currPos += 4;
                                    } else {
                                      s5 = peg$FAILED;
                                      if (peg$silentFails === 0) { peg$fail(peg$e52); }
                                    }
                                    if (s5 !== peg$FAILED) {
                                      s4 = s5;
                                    } else {
                                      peg$currPos = s4;
                                      s4 = peg$FAILED;
                                    }
                                    if (s4 === peg$FAILED) {
                                      s4 = peg$currPos;
                                      if (input.substr(peg$currPos, 7).toLowerCase() === peg$c48) {
                                        s5 = input.substr(peg$currPos, 7);
                                        peg$currPos += 7;
                                      } else {
                                        s5 = peg$FAILED;
                                        if (peg$silentFails === 0) { peg$fail(peg$e53); }
                                      }
                                      if (s5 !== peg$FAILED) {
                                        s4 = s5;
                                      } else {
                                        peg$currPos = s4;
                                        s4 = peg$FAILED;
                                      }
                                      if (s4 === peg$FAILED) {
                                        s4 = peg$currPos;
                                        if (input.substr(peg$currPos, 5).toLowerCase() === peg$c49) {
                                          s5 = input.substr(peg$currPos, 5);
                                          peg$currPos += 5;
                                        } else {
                                          s5 = peg$FAILED;
                                          if (peg$silentFails === 0) { peg$fail(peg$e54); }
                                        }
                                        if (s5 !== peg$FAILED) {
                                          s4 = s5;
                                        } else {
                                          peg$currPos = s4;
                                          s4 = peg$FAILED;
                                        }
                                        if (s4 === peg$FAILED) {
                                          s4 = peg$currPos;
                                          if (input.substr(peg$currPos, 6).toLowerCase() === peg$c50) {
                                            s5 = input.substr(peg$currPos, 6);
                                            peg$currPos += 6;
                                          } else {
                                            s5 = peg$FAILED;
                                            if (peg$silentFails === 0) { peg$fail(peg$e55); }
                                          }
                                          if (s5 !== peg$FAILED) {
                                            s4 = s5;
                                          } else {
                                            peg$currPos = s4;
                                            s4 = peg$FAILED;
                                          }
                                          if (s4 === peg$FAILED) {
                                            s4 = peg$currPos;
                                            if (input.substr(peg$currPos, 4).toLowerCase() === peg$c51) {
                                              s5 = input.substr(peg$currPos, 4);
                                              peg$currPos += 4;
                                            } else {
                                              s5 = peg$FAILED;
                                              if (peg$silentFails === 0) { peg$fail(peg$e56); }
                                            }
                                            if (s5 !== peg$FAILED) {
                                              s4 = s5;
                                            } else {
                                              peg$currPos = s4;
                                              s4 = peg$FAILED;
                                            }
                                            if (s4 === peg$FAILED) {
                                              s4 = peg$currPos;
                                              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c52) {
                                                s5 = input.substr(peg$currPos, 5);
                                                peg$currPos += 5;
                                              } else {
                                                s5 = peg$FAILED;
                                                if (peg$silentFails === 0) { peg$fail(peg$e57); }
                                              }
                                              if (s5 !== peg$FAILED) {
                                                s4 = s5;
                                              } else {
                                                peg$currPos = s4;
                                                s4 = peg$FAILED;
                                              }
                                              if (s4 === peg$FAILED) {
                                                s4 = peg$currPos;
                                                if (input.substr(peg$currPos, 10).toLowerCase() === peg$c53) {
                                                  s5 = input.substr(peg$currPos, 10);
                                                  peg$currPos += 10;
                                                } else {
                                                  s5 = peg$FAILED;
                                                  if (peg$silentFails === 0) { peg$fail(peg$e58); }
                                                }
                                                if (s5 !== peg$FAILED) {
                                                  s4 = s5;
                                                } else {
                                                  peg$currPos = s4;
                                                  s4 = peg$FAILED;
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseFunctionsTwoParams() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 4).toLowerCase() === peg$c54) {
              s5 = input.substr(peg$currPos, 4);
              peg$currPos += 4;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e59); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c55) {
                s5 = input.substr(peg$currPos, 5);
                peg$currPos += 5;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e60); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
              if (s4 === peg$FAILED) {
                s4 = peg$currPos;
                if (input.substr(peg$currPos, 6).toLowerCase() === peg$c56) {
                  s5 = input.substr(peg$currPos, 6);
                  peg$currPos += 6;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e61); }
                }
                if (s5 !== peg$FAILED) {
                  s4 = s5;
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
                if (s4 === peg$FAILED) {
                  s4 = peg$currPos;
                  if (input.substr(peg$currPos, 8).toLowerCase() === peg$c57) {
                    s5 = input.substr(peg$currPos, 8);
                    peg$currPos += 8;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e62); }
                  }
                  if (s5 !== peg$FAILED) {
                    s4 = s5;
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 === peg$FAILED) {
                    s4 = peg$currPos;
                    if (input.substr(peg$currPos, 7).toLowerCase() === peg$c58) {
                      s5 = input.substr(peg$currPos, 7);
                      peg$currPos += 7;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e63); }
                    }
                    if (s5 !== peg$FAILED) {
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                    if (s4 === peg$FAILED) {
                      s4 = peg$currPos;
                      if (input.substr(peg$currPos, 9).toLowerCase() === peg$c59) {
                        s5 = input.substr(peg$currPos, 9);
                        peg$currPos += 9;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e64); }
                      }
                      if (s5 !== peg$FAILED) {
                        s4 = s5;
                      } else {
                        peg$currPos = s4;
                        s4 = peg$FAILED;
                      }
                      if (s4 === peg$FAILED) {
                        s4 = peg$currPos;
                        if (input.substr(peg$currPos, 4).toLowerCase() === peg$c60) {
                          s5 = input.substr(peg$currPos, 4);
                          peg$currPos += 4;
                        } else {
                          s5 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e65); }
                        }
                        if (s5 !== peg$FAILED) {
                          s4 = s5;
                        } else {
                          peg$currPos = s4;
                          s4 = peg$FAILED;
                        }
                        if (s4 === peg$FAILED) {
                          s4 = peg$currPos;
                          if (input.substr(peg$currPos, 4).toLowerCase() === peg$c61) {
                            s5 = input.substr(peg$currPos, 4);
                            peg$currPos += 4;
                          } else {
                            s5 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e66); }
                          }
                          if (s5 !== peg$FAILED) {
                            s4 = s5;
                          } else {
                            peg$currPos = s4;
                            s4 = peg$FAILED;
                          }
                          if (s4 === peg$FAILED) {
                            s4 = peg$currPos;
                            if (input.substr(peg$currPos, 5).toLowerCase() === peg$c62) {
                              s5 = input.substr(peg$currPos, 5);
                              peg$currPos += 5;
                            } else {
                              s5 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e67); }
                            }
                            if (s5 !== peg$FAILED) {
                              s4 = s5;
                            } else {
                              peg$currPos = s4;
                              s4 = peg$FAILED;
                            }
                            if (s4 === peg$FAILED) {
                              s4 = peg$currPos;
                              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c63) {
                                s5 = input.substr(peg$currPos, 5);
                                peg$currPos += 5;
                              } else {
                                s5 = peg$FAILED;
                                if (peg$silentFails === 0) { peg$fail(peg$e68); }
                              }
                              if (s5 !== peg$FAILED) {
                                s4 = s5;
                              } else {
                                peg$currPos = s4;
                                s4 = peg$FAILED;
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseFunctionsThreeParams() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 12).toLowerCase() === peg$c64) {
              s5 = input.substr(peg$currPos, 12);
              peg$currPos += 12;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e69); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 6).toLowerCase() === peg$c65) {
                s5 = input.substr(peg$currPos, 6);
                peg$currPos += 6;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e70); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
              if (s4 === peg$FAILED) {
                s4 = peg$currPos;
                if (input.substr(peg$currPos, 5).toLowerCase() === peg$c66) {
                  s5 = input.substr(peg$currPos, 5);
                  peg$currPos += 5;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e71); }
                }
                if (s5 !== peg$FAILED) {
                  s4 = s5;
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
                if (s4 === peg$FAILED) {
                  s4 = peg$currPos;
                  if (input.substr(peg$currPos, 4).toLowerCase() === peg$c67) {
                    s5 = input.substr(peg$currPos, 4);
                    peg$currPos += 4;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e72); }
                  }
                  if (s5 !== peg$FAILED) {
                    s4 = s5;
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 === peg$FAILED) {
                    s4 = peg$currPos;
                    if (input.substr(peg$currPos, 8).toLowerCase() === peg$c68) {
                      s5 = input.substr(peg$currPos, 8);
                      peg$currPos += 8;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e73); }
                    }
                    if (s5 !== peg$FAILED) {
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                    if (s4 === peg$FAILED) {
                      s4 = peg$currPos;
                      if (input.substr(peg$currPos, 3).toLowerCase() === peg$c69) {
                        s5 = input.substr(peg$currPos, 3);
                        peg$currPos += 3;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e74); }
                      }
                      if (s5 !== peg$FAILED) {
                        s4 = s5;
                      } else {
                        peg$currPos = s4;
                        s4 = peg$FAILED;
                      }
                      if (s4 === peg$FAILED) {
                        s4 = peg$currPos;
                        if (input.substr(peg$currPos, 7).toLowerCase() === peg$c70) {
                          s5 = input.substr(peg$currPos, 7);
                          peg$currPos += 7;
                        } else {
                          s5 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e75); }
                        }
                        if (s5 !== peg$FAILED) {
                          s4 = s5;
                        } else {
                          peg$currPos = s4;
                          s4 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseFunctionsManyParams() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 7).toLowerCase() === peg$c71) {
              s5 = input.substr(peg$currPos, 7);
              peg$currPos += 7;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e76); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c72) {
                s5 = input.substr(peg$currPos, 5);
                peg$currPos += 5;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e77); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
              if (s4 === peg$FAILED) {
                s4 = peg$currPos;
                if (input.substr(peg$currPos, 8).toLowerCase() === peg$c73) {
                  s5 = input.substr(peg$currPos, 8);
                  peg$currPos += 8;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e78); }
                }
                if (s5 !== peg$FAILED) {
                  s4 = s5;
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
                if (s4 === peg$FAILED) {
                  s4 = peg$currPos;
                  if (input.substr(peg$currPos, 14).toLowerCase() === peg$c74) {
                    s5 = input.substr(peg$currPos, 14);
                    peg$currPos += 14;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e79); }
                  }
                  if (s5 !== peg$FAILED) {
                    s4 = s5;
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 === peg$FAILED) {
                    s4 = peg$currPos;
                    if (input.substr(peg$currPos, 5).toLowerCase() === peg$c75) {
                      s5 = input.substr(peg$currPos, 5);
                      peg$currPos += 5;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e80); }
                    }
                    if (s5 !== peg$FAILED) {
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                    if (s4 === peg$FAILED) {
                      s4 = peg$currPos;
                      if (input.substr(peg$currPos, 9).toLowerCase() === peg$c76) {
                        s5 = input.substr(peg$currPos, 9);
                        peg$currPos += 9;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e81); }
                      }
                      if (s5 !== peg$FAILED) {
                        s4 = s5;
                      } else {
                        peg$currPos = s4;
                        s4 = peg$FAILED;
                      }
                      if (s4 === peg$FAILED) {
                        s4 = peg$currPos;
                        if (input.substr(peg$currPos, 7).toLowerCase() === peg$c77) {
                          s5 = input.substr(peg$currPos, 7);
                          peg$currPos += 7;
                        } else {
                          s5 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e82); }
                        }
                        if (s5 !== peg$FAILED) {
                          s4 = s5;
                        } else {
                          peg$currPos = s4;
                          s4 = peg$FAILED;
                        }
                        if (s4 === peg$FAILED) {
                          s4 = peg$currPos;
                          if (input.substr(peg$currPos, 6).toLowerCase() === peg$c78) {
                            s5 = input.substr(peg$currPos, 6);
                            peg$currPos += 6;
                          } else {
                            s5 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e83); }
                          }
                          if (s5 !== peg$FAILED) {
                            s4 = s5;
                          } else {
                            peg$currPos = s4;
                            s4 = peg$FAILED;
                          }
                          if (s4 === peg$FAILED) {
                            s4 = peg$currPos;
                            if (input.substr(peg$currPos, 6).toLowerCase() === peg$c79) {
                              s5 = input.substr(peg$currPos, 6);
                              peg$currPos += 6;
                            } else {
                              s5 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e84); }
                            }
                            if (s5 !== peg$FAILED) {
                              s4 = s5;
                            } else {
                              peg$currPos = s4;
                              s4 = peg$FAILED;
                            }
                            if (s4 === peg$FAILED) {
                              s4 = peg$currPos;
                              if (input.substr(peg$currPos, 6).toLowerCase() === peg$c80) {
                                s5 = input.substr(peg$currPos, 6);
                                peg$currPos += 6;
                              } else {
                                s5 = peg$FAILED;
                                if (peg$silentFails === 0) { peg$fail(peg$e85); }
                              }
                              if (s5 !== peg$FAILED) {
                                s4 = s5;
                              } else {
                                peg$currPos = s4;
                                s4 = peg$FAILED;
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseGroupLockParameter() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$parseParamSeparatorComma();
        if (s1 !== peg$FAILED) {
          s2 = peg$parse_();
          s3 = peg$parseExpressionTextNoComma();
          if (s3 !== peg$FAILED) {
            s4 = peg$parse_();
            s1 = [s1, s2, s3, s4];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseParamSeparatorComma() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 44) {
          s1 = peg$c5;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e5); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f14();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseTSMathFunction() {
        var s0, s1, s3, s5, s6;

        s0 = peg$currPos;
        s1 = peg$parseDiceOrCalc();
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseMathExpression();
          if (s3 !== peg$FAILED) {
            peg$parse_();
            s5 = peg$currPos;
            peg$silentFails++;
            if (input.charCodeAt(peg$currPos) === 47) {
              s6 = peg$c0;
              peg$currPos++;
            } else {
              s6 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            peg$silentFails--;
            if (s6 === peg$FAILED) {
              s5 = undefined;
            } else {
              peg$currPos = s5;
              s5 = peg$FAILED;
            }
            if (s5 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 125) {
                s6 = peg$c16;
                peg$currPos++;
              } else {
                s6 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e20); }
              }
              if (s6 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f15();
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$parseMathOneParamFunctions();
          if (s0 === peg$FAILED) {
            s0 = peg$parseMathTwoParamFunctions();
            if (s0 === peg$FAILED) {
              s0 = peg$parseMathManyParamFunctions();
              if (s0 === peg$FAILED) {
                s0 = peg$parseMathPowerFunction();
              }
            }
          }
        }

        return s0;
      }

      function peg$parseDiceOrCalc() {
        var s0, s1, s2, s4, s5;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$currPos;
            if (input.substr(peg$currPos, 4).toLowerCase() === peg$c81) {
              s5 = input.substr(peg$currPos, 4);
              peg$currPos += 4;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e86); }
            }
            if (s5 !== peg$FAILED) {
              s4 = s5;
            } else {
              peg$currPos = s4;
              s4 = peg$FAILED;
            }
            if (s4 === peg$FAILED) {
              s4 = peg$currPos;
              if (input.substr(peg$currPos, 4).toLowerCase() === peg$c82) {
                s5 = input.substr(peg$currPos, 4);
                peg$currPos += 4;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e87); }
              }
              if (s5 !== peg$FAILED) {
                s4 = s5;
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 126) {
                s5 = peg$c13;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e16); }
              }
              if (s5 !== peg$FAILED) {
                peg$savedPos = s0;
                s0 = peg$f16(s4);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathOneParamFunctions() {
        var s0, s1, s2, s4, s6, s8, s9;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$parseMathOneParamFunctionsNames();
            if (s4 !== peg$FAILED) {
              peg$parse_();
              s6 = peg$parseExpression();
              if (s6 !== peg$FAILED) {
                peg$parse_();
                s8 = peg$currPos;
                peg$silentFails++;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s9 = peg$c0;
                  peg$currPos++;
                } else {
                  s9 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                peg$silentFails--;
                if (s9 === peg$FAILED) {
                  s8 = undefined;
                } else {
                  peg$currPos = s8;
                  s8 = peg$FAILED;
                }
                if (s8 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 125) {
                    s9 = peg$c16;
                    peg$currPos++;
                  } else {
                    s9 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e20); }
                  }
                  if (s9 !== peg$FAILED) {
                    peg$savedPos = s0;
                    s0 = peg$f15();
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathTwoParamFunctions() {
        var s0, s1, s2, s4, s6, s8, s10, s12, s13;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$parseMathTwoParamFunctionsNames();
            if (s4 !== peg$FAILED) {
              peg$parse_();
              s6 = peg$parseExpressionTextNoComma();
              if (s6 !== peg$FAILED) {
                peg$parse_();
                s8 = peg$parseParamSeparatorComma();
                if (s8 !== peg$FAILED) {
                  peg$parse_();
                  s10 = peg$parseExpression();
                  if (s10 !== peg$FAILED) {
                    peg$parse_();
                    s12 = peg$currPos;
                    peg$silentFails++;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s13 = peg$c0;
                      peg$currPos++;
                    } else {
                      s13 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    peg$silentFails--;
                    if (s13 === peg$FAILED) {
                      s12 = undefined;
                    } else {
                      peg$currPos = s12;
                      s12 = peg$FAILED;
                    }
                    if (s12 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 125) {
                        s13 = peg$c16;
                        peg$currPos++;
                      } else {
                        s13 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e20); }
                      }
                      if (s13 !== peg$FAILED) {
                        peg$savedPos = s0;
                        s0 = peg$f15();
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathManyParamFunctions() {
        var s0, s1, s2, s4, s6, s8, s9, s10, s11, s12;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$parseMathManyParamFunctionsNames();
            if (s4 !== peg$FAILED) {
              peg$parse_();
              s6 = peg$parseExpressionTextNoComma();
              if (s6 !== peg$FAILED) {
                peg$parse_();
                s8 = [];
                s9 = peg$currPos;
                s10 = peg$parseParamSeparatorComma();
                if (s10 !== peg$FAILED) {
                  s11 = peg$parse_();
                  s12 = peg$parseExpressionTextNoComma();
                  if (s12 !== peg$FAILED) {
                    s10 = [s10, s11, s12];
                    s9 = s10;
                  } else {
                    peg$currPos = s9;
                    s9 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s9;
                  s9 = peg$FAILED;
                }
                if (s9 !== peg$FAILED) {
                  while (s9 !== peg$FAILED) {
                    s8.push(s9);
                    s9 = peg$currPos;
                    s10 = peg$parseParamSeparatorComma();
                    if (s10 !== peg$FAILED) {
                      s11 = peg$parse_();
                      s12 = peg$parseExpressionTextNoComma();
                      if (s12 !== peg$FAILED) {
                        s10 = [s10, s11, s12];
                        s9 = s10;
                      } else {
                        peg$currPos = s9;
                        s9 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s9;
                      s9 = peg$FAILED;
                    }
                  }
                } else {
                  s8 = peg$FAILED;
                }
                if (s8 !== peg$FAILED) {
                  s9 = peg$parse_();
                  s10 = peg$currPos;
                  peg$silentFails++;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s11 = peg$c0;
                    peg$currPos++;
                  } else {
                    s11 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  peg$silentFails--;
                  if (s11 === peg$FAILED) {
                    s10 = undefined;
                  } else {
                    peg$currPos = s10;
                    s10 = peg$FAILED;
                  }
                  if (s10 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s11 = peg$c16;
                      peg$currPos++;
                    } else {
                      s11 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s11 !== peg$FAILED) {
                      peg$savedPos = s0;
                      s0 = peg$f15();
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathOneParamFunctionsNames() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.substr(peg$currPos, 3).toLowerCase() === peg$c83) {
          s2 = input.substr(peg$currPos, 3);
          peg$currPos += 3;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e88); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.substr(peg$currPos, 4).toLowerCase() === peg$c84) {
            s2 = input.substr(peg$currPos, 4);
            peg$currPos += 4;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e89); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            if (input.substr(peg$currPos, 5).toLowerCase() === peg$c85) {
              s2 = input.substr(peg$currPos, 5);
              peg$currPos += 5;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e90); }
            }
            if (s2 !== peg$FAILED) {
              s1 = s2;
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
            if (s1 === peg$FAILED) {
              s1 = peg$currPos;
              if (input.substr(peg$currPos, 5).toLowerCase() === peg$c86) {
                s2 = input.substr(peg$currPos, 5);
                peg$currPos += 5;
              } else {
                s2 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e91); }
              }
              if (s2 !== peg$FAILED) {
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
              if (s1 === peg$FAILED) {
                s1 = peg$currPos;
                if (input.substr(peg$currPos, 4).toLowerCase() === peg$c87) {
                  s2 = input.substr(peg$currPos, 4);
                  peg$currPos += 4;
                } else {
                  s2 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e92); }
                }
                if (s2 !== peg$FAILED) {
                  s1 = s2;
                } else {
                  peg$currPos = s1;
                  s1 = peg$FAILED;
                }
              }
            }
          }
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 126) {
            s2 = peg$c13;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e16); }
          }
          if (s2 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f16(s1);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathTwoParamFunctionsNames() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.substr(peg$currPos, 5).toLowerCase() === peg$c88) {
          s2 = input.substr(peg$currPos, 5);
          peg$currPos += 5;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e93); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.substr(peg$currPos, 3).toLowerCase() === peg$c89) {
            s2 = input.substr(peg$currPos, 3);
            peg$currPos += 3;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e94); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 126) {
            s2 = peg$c13;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e16); }
          }
          if (s2 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f16(s1);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathManyParamFunctionsNames() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.substr(peg$currPos, 3).toLowerCase() === peg$c90) {
          s2 = input.substr(peg$currPos, 3);
          peg$currPos += 3;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e95); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.substr(peg$currPos, 3).toLowerCase() === peg$c91) {
            s2 = input.substr(peg$currPos, 3);
            peg$currPos += 3;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e96); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 126) {
            s2 = peg$c13;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e16); }
          }
          if (s2 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f16(s1);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathPowerFunction() {
        var s0, s1, s2, s4, s6, s8, s10, s12, s13;

        s0 = peg$currPos;
        s1 = peg$currPos;
        peg$silentFails++;
        if (input.charCodeAt(peg$currPos) === 47) {
          s2 = peg$c0;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        peg$silentFails--;
        if (s2 === peg$FAILED) {
          s1 = undefined;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 123) {
            s2 = peg$c17;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e21); }
          }
          if (s2 !== peg$FAILED) {
            peg$parse_();
            s4 = peg$parseMathPower();
            if (s4 !== peg$FAILED) {
              peg$parse_();
              s6 = peg$parseValueNoCommaNorPower();
              if (s6 !== peg$FAILED) {
                peg$parse_();
                s8 = peg$parseMathPowerSeparator();
                if (s8 !== peg$FAILED) {
                  peg$parse_();
                  s10 = peg$parseExpression();
                  if (s10 !== peg$FAILED) {
                    peg$parse_();
                    s12 = peg$currPos;
                    peg$silentFails++;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s13 = peg$c0;
                      peg$currPos++;
                    } else {
                      s13 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    peg$silentFails--;
                    if (s13 === peg$FAILED) {
                      s12 = undefined;
                    } else {
                      peg$currPos = s12;
                      s12 = peg$FAILED;
                    }
                    if (s12 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 125) {
                        s13 = peg$c16;
                        peg$currPos++;
                      } else {
                        s13 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e20); }
                      }
                      if (s13 !== peg$FAILED) {
                        peg$savedPos = s0;
                        s0 = peg$f15();
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathPower() {
        var s0, s1, s2;

        s0 = peg$currPos;
        if (input.substr(peg$currPos, 5).toLowerCase() === peg$c92) {
          s1 = input.substr(peg$currPos, 5);
          peg$currPos += 5;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e97); }
        }
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 126) {
            s2 = peg$c13;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e16); }
          }
          if (s2 !== peg$FAILED) {
            peg$savedPos = s0;
            s0 = peg$f16(s1);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathPowerSeparator() {
        var s0, s1;

        s0 = peg$currPos;
        if (peg$r5.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e98); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f19();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseMathExpression() {
        var s0, s1, s2, s3, s4, s5, s6, s7;

        s0 = peg$currPos;
        s1 = peg$parseMathTerm();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$currPos;
          s4 = peg$parse_();
          s5 = peg$parseMathSum();
          if (s5 !== peg$FAILED) {
            s6 = peg$parse_();
            s7 = peg$parseMathTerm();
            if (s7 !== peg$FAILED) {
              s4 = [s4, s5, s6, s7];
              s3 = s4;
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
          } else {
            peg$currPos = s3;
            s3 = peg$FAILED;
          }
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$currPos;
            s4 = peg$parse_();
            s5 = peg$parseMathSum();
            if (s5 !== peg$FAILED) {
              s6 = peg$parse_();
              s7 = peg$parseMathTerm();
              if (s7 !== peg$FAILED) {
                s4 = [s4, s5, s6, s7];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
          }
          peg$savedPos = s0;
          s0 = peg$f20();
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathSum() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 43) {
          s2 = peg$c93;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e99); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 45) {
            s2 = peg$c7;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e8); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f21(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseMathTerm() {
        var s0, s1, s2, s3, s4, s5, s6, s7;

        s0 = peg$currPos;
        s1 = peg$parseMathFactor();
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$currPos;
          s4 = peg$parse_();
          s5 = peg$parseMathMult();
          if (s5 !== peg$FAILED) {
            s6 = peg$parse_();
            s7 = peg$parseMathFactor();
            if (s7 !== peg$FAILED) {
              s4 = [s4, s5, s6, s7];
              s3 = s4;
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
          } else {
            peg$currPos = s3;
            s3 = peg$FAILED;
          }
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$currPos;
            s4 = peg$parse_();
            s5 = peg$parseMathMult();
            if (s5 !== peg$FAILED) {
              s6 = peg$parse_();
              s7 = peg$parseMathFactor();
              if (s7 !== peg$FAILED) {
                s4 = [s4, s5, s6, s7];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
          }
          peg$savedPos = s0;
          s0 = peg$f22();
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseMathMult() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = peg$currPos;
        if (input.substr(peg$currPos, 1).toLowerCase() === peg$c94) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e100); }
        }
        if (s2 !== peg$FAILED) {
          s1 = s2;
        } else {
          peg$currPos = s1;
          s1 = peg$FAILED;
        }
        if (s1 === peg$FAILED) {
          s1 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 42) {
            s2 = peg$c4;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e4); }
          }
          if (s2 !== peg$FAILED) {
            s1 = s2;
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s2 = peg$c0;
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s2 !== peg$FAILED) {
              s1 = s2;
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f21(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseMathFactor() {
        var s0, s1, s3, s5;

        s0 = peg$currPos;
        s1 = peg$parseOpenBracket();
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseMathExpression();
          if (s3 !== peg$FAILED) {
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 41) {
              s5 = peg$c14;
              peg$currPos++;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e18); }
            }
            if (s5 !== peg$FAILED) {
              peg$savedPos = s0;
              s0 = peg$f23();
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$parseMathFactorExpression();
        }

        return s0;
      }

      function peg$parseMathFactorExpression() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = peg$parse_();
        s2 = peg$parseGroupCall();
        if (s2 !== peg$FAILED) {
          s3 = [];
          s4 = peg$parseMathFactorExpression();
          while (s4 !== peg$FAILED) {
            s3.push(s4);
            s4 = peg$parseMathFactorExpression();
          }
          s1 = [s1, s2, s3];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          s1 = peg$parse_();
          s2 = peg$parseTsFunction();
          if (s2 !== peg$FAILED) {
            s3 = [];
            s4 = peg$parseMathFactorExpression();
            while (s4 !== peg$FAILED) {
              s3.push(s4);
              s4 = peg$parseMathFactorExpression();
            }
            s1 = [s1, s2, s3];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$parse_();
            s2 = peg$parseVariableGet();
            if (s2 !== peg$FAILED) {
              s3 = [];
              s4 = peg$parseMathFactorExpression();
              while (s4 !== peg$FAILED) {
                s3.push(s4);
                s4 = peg$parseMathFactorExpression();
              }
              s1 = [s1, s2, s3];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              s1 = peg$parse_();
              s2 = peg$parseValueMathFactorExpression();
              if (s2 !== peg$FAILED) {
                s3 = [];
                s4 = peg$parseMathFactorExpression();
                while (s4 !== peg$FAILED) {
                  s3.push(s4);
                  s4 = peg$parseMathFactorExpression();
                }
                s1 = [s1, s2, s3];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            }
          }
        }

        return s0;
      }

      function peg$parseOpenBracket() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 40) {
          s1 = peg$c15;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e19); }
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f24();
        }
        s0 = s1;

        return s0;
      }

      function peg$parseParamOption() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r6.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e101); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r6.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e101); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      function peg$parseValue() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainText();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainText() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r7.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e102); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r7.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e102); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueIfPart() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextIfPart();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextIfPart() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r8.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e103); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r8.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e103); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueVariableIdentifier() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextVariableExpression();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextVariableExpression() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r9.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e104); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r9.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e104); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueGroupIdentifier() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextGroupExpression();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextGroupExpression() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r10.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e105); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r10.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e105); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueMathFactorExpression() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextValueMathFactorExpression();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextValueMathFactorExpression() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r11.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e106); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r11.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e106); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueIfSlash() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextIfSlash();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextIfSlash() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r12.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e107); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r12.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e107); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueIfColon() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextIfColon();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextIfColon() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r13.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e108); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r13.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e108); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueNoComma() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextNoComma();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextNoComma() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r14.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e109); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r14.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e109); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueQuotation() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextQuotation();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextQuotation() {
        var s0, s1, s2, s3, s4, s5;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 34) {
          s1 = peg$c95;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e110); }
        }
        if (s1 !== peg$FAILED) {
          s2 = [];
          if (peg$r15.test(input.charAt(peg$currPos))) {
            s3 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e111); }
          }
          if (s3 === peg$FAILED) {
            s3 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s4 = peg$c0;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s4 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 37) {
                s5 = peg$c1;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e1); }
              }
              if (s5 !== peg$FAILED) {
                s3 = s5;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            if (s3 === peg$FAILED) {
              s3 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s4 = peg$c0;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s4 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 91) {
                  s5 = peg$c12;
                  peg$currPos++;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e15); }
                }
                if (s5 !== peg$FAILED) {
                  s3 = s5;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
              if (s3 === peg$FAILED) {
                s3 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s4 = peg$c0;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s4 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 93) {
                    s5 = peg$c11;
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e14); }
                  }
                  if (s5 !== peg$FAILED) {
                    s3 = s5;
                  } else {
                    peg$currPos = s3;
                    s3 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
                if (s3 === peg$FAILED) {
                  s3 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s4 = peg$c0;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s4 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 123) {
                      s5 = peg$c17;
                      peg$currPos++;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e21); }
                    }
                    if (s5 !== peg$FAILED) {
                      s3 = s5;
                    } else {
                      peg$currPos = s3;
                      s3 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s3;
                    s3 = peg$FAILED;
                  }
                  if (s3 === peg$FAILED) {
                    s3 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s4 = peg$c0;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s4 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 125) {
                        s5 = peg$c16;
                        peg$currPos++;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e20); }
                      }
                      if (s5 !== peg$FAILED) {
                        s3 = s5;
                      } else {
                        peg$currPos = s3;
                        s3 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s3;
                      s3 = peg$FAILED;
                    }
                    if (s3 === peg$FAILED) {
                      s3 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s4 = peg$c0;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s4 !== peg$FAILED) {
                        s3 = s4;
                      } else {
                        peg$currPos = s3;
                        s3 = peg$FAILED;
                      }
                    }
                  }
                }
              }
            }
          }
          if (s3 !== peg$FAILED) {
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              if (peg$r15.test(input.charAt(peg$currPos))) {
                s3 = input.charAt(peg$currPos);
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e111); }
              }
              if (s3 === peg$FAILED) {
                s3 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s4 = peg$c0;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s4 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 37) {
                    s5 = peg$c1;
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e1); }
                  }
                  if (s5 !== peg$FAILED) {
                    s3 = s5;
                  } else {
                    peg$currPos = s3;
                    s3 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
                if (s3 === peg$FAILED) {
                  s3 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s4 = peg$c0;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s4 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 91) {
                      s5 = peg$c12;
                      peg$currPos++;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e15); }
                    }
                    if (s5 !== peg$FAILED) {
                      s3 = s5;
                    } else {
                      peg$currPos = s3;
                      s3 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s3;
                    s3 = peg$FAILED;
                  }
                  if (s3 === peg$FAILED) {
                    s3 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s4 = peg$c0;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s4 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 93) {
                        s5 = peg$c11;
                        peg$currPos++;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e14); }
                      }
                      if (s5 !== peg$FAILED) {
                        s3 = s5;
                      } else {
                        peg$currPos = s3;
                        s3 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s3;
                      s3 = peg$FAILED;
                    }
                    if (s3 === peg$FAILED) {
                      s3 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s4 = peg$c0;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s4 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 123) {
                          s5 = peg$c17;
                          peg$currPos++;
                        } else {
                          s5 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e21); }
                        }
                        if (s5 !== peg$FAILED) {
                          s3 = s5;
                        } else {
                          peg$currPos = s3;
                          s3 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s3;
                        s3 = peg$FAILED;
                      }
                      if (s3 === peg$FAILED) {
                        s3 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s4 = peg$c0;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s4 !== peg$FAILED) {
                          if (input.charCodeAt(peg$currPos) === 125) {
                            s5 = peg$c16;
                            peg$currPos++;
                          } else {
                            s5 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e20); }
                          }
                          if (s5 !== peg$FAILED) {
                            s3 = s5;
                          } else {
                            peg$currPos = s3;
                            s3 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s3;
                          s3 = peg$FAILED;
                        }
                        if (s3 === peg$FAILED) {
                          s3 = peg$currPos;
                          if (input.charCodeAt(peg$currPos) === 47) {
                            s4 = peg$c0;
                            peg$currPos++;
                          } else {
                            s4 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e0); }
                          }
                          if (s4 !== peg$FAILED) {
                            s3 = s4;
                          } else {
                            peg$currPos = s3;
                            s3 = peg$FAILED;
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          } else {
            s2 = peg$FAILED;
          }
          if (s2 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 34) {
              s3 = peg$c95;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e110); }
            }
            if (s3 !== peg$FAILED) {
              peg$savedPos = s0;
              s0 = peg$f26(s2);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseValueNoCommaNorPower() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextNoCommaNorPower();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextNoCommaNorPower() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r16.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e112); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r16.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e112); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseValueNoCommaNorCurlyBraces() {
        var s0, s1;

        s0 = peg$currPos;
        s1 = peg$parsePlainTextNoCommaNorCurlyBraces();
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f25(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parsePlainTextNoCommaNorCurlyBraces() {
        var s0, s1, s2, s3, s4;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r17.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e113); }
        }
        if (s2 === peg$FAILED) {
          s2 = peg$currPos;
          if (input.charCodeAt(peg$currPos) === 47) {
            s3 = peg$c0;
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e0); }
          }
          if (s3 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 37) {
              s4 = peg$c1;
              peg$currPos++;
            } else {
              s4 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s4 !== peg$FAILED) {
              s2 = s4;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 47) {
              s3 = peg$c0;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e0); }
            }
            if (s3 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 91) {
                s4 = peg$c12;
                peg$currPos++;
              } else {
                s4 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e15); }
              }
              if (s4 !== peg$FAILED) {
                s2 = s4;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 93) {
                  s4 = peg$c11;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e14); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 123) {
                    s4 = peg$c17;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e21); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 125) {
                      s4 = peg$c16;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e20); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      s2 = s3;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  }
                }
              }
            }
          }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r17.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e113); }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 47) {
                s3 = peg$c0;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e0); }
              }
              if (s3 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 37) {
                  s4 = peg$c1;
                  peg$currPos++;
                } else {
                  s4 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e1); }
                }
                if (s4 !== peg$FAILED) {
                  s2 = s4;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
              if (s2 === peg$FAILED) {
                s2 = peg$currPos;
                if (input.charCodeAt(peg$currPos) === 47) {
                  s3 = peg$c0;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e0); }
                }
                if (s3 !== peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 91) {
                    s4 = peg$c12;
                    peg$currPos++;
                  } else {
                    s4 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e15); }
                  }
                  if (s4 !== peg$FAILED) {
                    s2 = s4;
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
                if (s2 === peg$FAILED) {
                  s2 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 47) {
                    s3 = peg$c0;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e0); }
                  }
                  if (s3 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 93) {
                      s4 = peg$c11;
                      peg$currPos++;
                    } else {
                      s4 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e14); }
                    }
                    if (s4 !== peg$FAILED) {
                      s2 = s4;
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s2;
                    s2 = peg$FAILED;
                  }
                  if (s2 === peg$FAILED) {
                    s2 = peg$currPos;
                    if (input.charCodeAt(peg$currPos) === 47) {
                      s3 = peg$c0;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e0); }
                    }
                    if (s3 !== peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 123) {
                        s4 = peg$c17;
                        peg$currPos++;
                      } else {
                        s4 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                      if (s4 !== peg$FAILED) {
                        s2 = s4;
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s2;
                      s2 = peg$FAILED;
                    }
                    if (s2 === peg$FAILED) {
                      s2 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 47) {
                        s3 = peg$c0;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e0); }
                      }
                      if (s3 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 125) {
                          s4 = peg$c16;
                          peg$currPos++;
                        } else {
                          s4 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e20); }
                        }
                        if (s4 !== peg$FAILED) {
                          s2 = s4;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s2;
                        s2 = peg$FAILED;
                      }
                      if (s2 === peg$FAILED) {
                        s2 = peg$currPos;
                        if (input.charCodeAt(peg$currPos) === 47) {
                          s3 = peg$c0;
                          peg$currPos++;
                        } else {
                          s3 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e0); }
                        }
                        if (s3 !== peg$FAILED) {
                          s2 = s3;
                        } else {
                          peg$currPos = s2;
                          s2 = peg$FAILED;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          peg$savedPos = s0;
          s1 = peg$f26(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseName() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r19.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e115); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r19.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e115); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      function peg$parseint() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r11.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e106); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r11.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e106); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s0 = input.substring(s0, peg$currPos);
        } else {
          s0 = s1;
        }

        return s0;
      }

      function peg$parse_() {
        var s0, s1, s2, s3, s4, s5, s6;

        peg$silentFails++;
        s0 = peg$currPos;
        s1 = peg$parse__();
        s2 = peg$currPos;
        if (peg$r20.test(input.charAt(peg$currPos))) {
          s3 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s3 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e117); }
        }
        if (s3 !== peg$FAILED) {
          s4 = [];
          s5 = peg$parseComment();
          while (s5 !== peg$FAILED) {
            s4.push(s5);
            s5 = peg$parseComment();
          }
          if (input.charCodeAt(peg$currPos) === 95) {
            s5 = peg$c96;
            peg$currPos++;
          } else {
            s5 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e118); }
          }
          if (s5 !== peg$FAILED) {
            s6 = peg$parse__();
            s3 = [s3, s4, s5, s6];
            s2 = s3;
          } else {
            peg$currPos = s2;
            s2 = peg$FAILED;
          }
        } else {
          peg$currPos = s2;
          s2 = peg$FAILED;
        }
        if (s2 === peg$FAILED) {
          s2 = null;
        }
        s1 = [s1, s2];
        s0 = s1;
        peg$silentFails--;
        s1 = peg$FAILED;
        if (peg$silentFails === 0) { peg$fail(peg$e116); }

        return s0;
      }

      function peg$parse__() {
        var s0, s1;

        peg$silentFails++;
        s0 = [];
        if (peg$r21.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e120); }
        }
        while (s1 !== peg$FAILED) {
          s0.push(s1);
          if (peg$r21.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e120); }
          }
        }
        peg$silentFails--;
        s1 = peg$FAILED;
        if (peg$silentFails === 0) { peg$fail(peg$e119); }

        return s0;
      }

      function peg$parseIgnore() {
        var s0, s1;

        s0 = [];
        s1 = peg$parseLineEnd();
        if (s1 === peg$FAILED) {
          s1 = peg$parseComment();
        }
        if (s1 !== peg$FAILED) {
          while (s1 !== peg$FAILED) {
            s0.push(s1);
            s1 = peg$parseLineEnd();
            if (s1 === peg$FAILED) {
              s1 = peg$parseComment();
            }
          }
        } else {
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseLineEnd() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parse__();
        if (input.charCodeAt(peg$currPos) === 10) {
          s2 = peg$c97;
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e121); }
        }
        if (s2 !== peg$FAILED) {
          s3 = peg$parse__();
          s1 = [s1, s2, s3];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseComment() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        if (peg$r22.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e122); }
        }
        if (s1 !== peg$FAILED) {
          s2 = [];
          if (peg$r23.test(input.charAt(peg$currPos))) {
            s3 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e123); }
          }
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            if (peg$r23.test(input.charAt(peg$currPos))) {
              s3 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e123); }
            }
          }
          if (peg$r20.test(input.charAt(peg$currPos))) {
            s3 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s3 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e117); }
          }
          if (s3 !== peg$FAILED) {
            s1 = [s1, s2, s3];
            s0 = s1;
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }


        /**
         * ErrorHandlung helper catches exceptions from actionCallback and creates error from Peggy with location
         * information. This needs to be defined in the per Parser context, to have access to the error-Function.
         * @param actionCallback to execute and handle errors for.
         */
        function errorHandling(actionCallback) {
          try {
            actionCallback();
          } catch (actionError) {
            const loc = location();
            const before = input.substring(Math.max(0, loc.start.offset - 100), loc.start.offset);
            const start = loc.start.offset;
            let end = loc.end.offset;
            let content = input.substring(start, end);
            if (end - start > 200) {
              content = input.substring(start, start + 100) + '||<||stripped||>||' + input.substring(end - 100, end);
            }
            const after = input.substring(loc.end.offset, Math.min(input.length, loc.end.offset + 100));
            const errorLocation = `Lines from ${loc.start.line} to ${loc.end.line}', columns from ${loc.start.column} to ${loc.end.column}, FileOffset from ${loc.start.offset} to ${loc.end.offset} \nText:>>>>\n${before}||>|${content}|<||${after}\n<<<<`;
            throw Error(`Error '${actionError}' at location '${errorLocation}'`);
          }
        }


      peg$result = peg$startRuleFunction();

      if (peg$result !== peg$FAILED && peg$currPos === input.length) {
        return peg$result;
      } else {
        if (peg$result !== peg$FAILED && peg$currPos < input.length) {
          peg$fail(peg$endExpectation());
        }

        throw peg$buildStructuredError(
          peg$maxFailExpected,
          peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
          peg$maxFailPos < input.length
            ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1)
            : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
        );
      }
    }

    var peggytable = {
      SyntaxError: peg$SyntaxError$1,
      parse: peg$parse$1
    };

    class Tableparser {
        parse(table, options) {
            try {
                peggytable.parse(table, options);
            }
            catch (error) {
                const se = error;
                if (se.location) {
                    const loc = se.location;
                    const before = table.substring(Math.max(0, loc.start.offset - 100), loc.start.offset);
                    const start = loc.start.offset;
                    const end = loc.end.offset;
                    let content = table.substring(start, end);
                    if (end - start > 200) {
                        content = table.substring(start, start + 100) + '||<||stripped||>||' + table.substring(end - 100, end);
                    }
                    const after = table.substring(loc.end.offset, Math.min(table.length, loc.end.offset + 100));
                    const errorLocation = `Lines from ${loc.start.line} to ${loc.end.line}', columns from ${loc.start.column} to ${loc.end.column}, FileOffset from ${loc.start.offset} to ${loc.end.offset} \nText:>>>>\n${before}||>|${content}|<||${after}\n<<<<`;
                    throw Error(`Error '${se}' at location '${errorLocation}', stack=${options.pf.getStackRepresentationForError()}`);
                }
                throw error;
            }
        }
    }
    const tableparser = new Tableparser();

    /* eslint-disable prefer-const */
    /* eslint-disable @typescript-eslint/no-unused-vars */
    /* eslint-disable @typescript-eslint/no-explicit-any */


    function peg$subclass(child, parent) {
      function C() { this.constructor = child; }
      C.prototype = parent.prototype;
      child.prototype = new C();
    }

    function peg$SyntaxError(message, expected, found, location) {
      var self = Error.call(this, message);
      if (Object.setPrototypeOf) {
        Object.setPrototypeOf(self, peg$SyntaxError.prototype);
      }
      self.expected = expected;
      self.found = found;
      self.location = location;
      self.name = "SyntaxError";
      return self;
    }

    peg$subclass(peg$SyntaxError, Error);

    function peg$padEnd(str, targetLength, padString) {
      padString = padString || " ";
      if (str.length > targetLength) { return str; }
      targetLength -= str.length;
      padString += padString.repeat(targetLength);
      return str + padString.slice(0, targetLength);
    }

    peg$SyntaxError.prototype.format = function(sources) {
      var str = "Error: " + this.message;
      if (this.location) {
        var src = null;
        var k;
        for (k = 0; k < sources.length; k++) {
          if (sources[k].source === this.location.source) {
            src = sources[k].text.split(/\r\n|\n|\r/g);
            break;
          }
        }
        var s = this.location.start;
        var loc = this.location.source + ":" + s.line + ":" + s.column;
        if (src) {
          var e = this.location.end;
          var filler = peg$padEnd("", s.line.toString().length);
          var line = src[s.line - 1];
          var last = s.line === e.line ? e.column : line.length + 1;
          str += "\n --> " + loc + "\n"
              + filler + " |\n"
              + s.line + " | " + line + "\n"
              + filler + " | " + peg$padEnd("", s.column - 1)
              + peg$padEnd("", last - s.column, "^");
        } else {
          str += "\n at " + loc;
        }
      }
      return str;
    };

    peg$SyntaxError.buildMessage = function(expected, found) {
      var DESCRIBE_EXPECTATION_FNS = {
        literal: function(expectation) {
          return "\"" + literalEscape(expectation.text) + "\"";
        },

        class: function(expectation) {
          var escapedParts = expectation.parts.map(function(part) {
            return Array.isArray(part)
              ? classEscape(part[0]) + "-" + classEscape(part[1])
              : classEscape(part);
          });

          return "[" + (expectation.inverted ? "^" : "") + escapedParts + "]";
        },

        any: function() {
          return "any character";
        },

        end: function() {
          return "end of input";
        },

        other: function(expectation) {
          return expectation.description;
        }
      };

      function hex(ch) {
        return ch.charCodeAt(0).toString(16).toUpperCase();
      }

      function literalEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/"/g,  "\\\"")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function classEscape(s) {
        return s
          .replace(/\\/g, "\\\\")
          .replace(/\]/g, "\\]")
          .replace(/\^/g, "\\^")
          .replace(/-/g,  "\\-")
          .replace(/\0/g, "\\0")
          .replace(/\t/g, "\\t")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/[\x00-\x0F]/g,          function(ch) { return "\\x0" + hex(ch); })
          .replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) { return "\\x"  + hex(ch); });
      }

      function describeExpectation(expectation) {
        return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
      }

      function describeExpected(expected) {
        var descriptions = expected.map(describeExpectation);
        var i, j;

        descriptions.sort();

        if (descriptions.length > 0) {
          for (i = 1, j = 1; i < descriptions.length; i++) {
            if (descriptions[i - 1] !== descriptions[i]) {
              descriptions[j] = descriptions[i];
              j++;
            }
          }
          descriptions.length = j;
        }

        switch (descriptions.length) {
          case 1:
            return descriptions[0];

          case 2:
            return descriptions[0] + " or " + descriptions[1];

          default:
            return descriptions.slice(0, -1).join(", ")
              + ", or "
              + descriptions[descriptions.length - 1];
        }
      }

      function describeFound(found) {
        return found ? "\"" + literalEscape(found) + "\"" : "end of input";
      }

      return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
    };

    function peg$parse(input, options) {
      options = options !== undefined ? options : {};

      var peg$FAILED = {};
      var peg$source = options.grammarSource;

      var peg$startRuleFunctions = { Content: peg$parseContent };
      var peg$startRuleFunction = peg$parseContent;

      var peg$c0 = "<";
      var peg$c1 = "/>";
      var peg$c2 = ">";
      var peg$c3 = "</";
      var peg$c4 = " ";
      var peg$c5 = "=";
      var peg$c6 = "\n";
      var peg$c7 = "&gt;";
      var peg$c8 = "&nbsp;";
      var peg$c9 = "&lt;";
      var peg$c10 = "&amp;";
      var peg$c11 = "&quot;";
      var peg$c12 = "&apos;";
      var peg$c13 = "\"\"\"";
      var peg$c14 = "'";
      var peg$c15 = "\"";
      var peg$c16 = "'''";
      var peg$c17 = "#";
      var peg$c18 = "\\0";
      var peg$c19 = "\\b";
      var peg$c20 = "\\t";
      var peg$c21 = "\\n";
      var peg$c22 = "\\v";
      var peg$c23 = "\\f";
      var peg$c24 = "\\r";
      var peg$c25 = "\\";
      var peg$c26 = "{";

      var peg$r0 = /^[a-zA-Z0-9\-]/;
      var peg$r1 = /^[a-zA-Z0-9]/;
      var peg$r2 = /^[^<>&\n]/;
      var peg$r3 = /^[0-9]/;
      var peg$r4 = /^[^"'\\#]/;
      var peg$r5 = /^[ ]/;

      var peg$e0 = peg$literalExpectation("<", false);
      var peg$e1 = peg$literalExpectation("/>", false);
      var peg$e2 = peg$literalExpectation(">", false);
      var peg$e3 = peg$literalExpectation("</", false);
      var peg$e4 = peg$literalExpectation(" ", false);
      var peg$e5 = peg$literalExpectation("=", false);
      var peg$e6 = peg$classExpectation([["a", "z"], ["A", "Z"], ["0", "9"], "-"], false, false);
      var peg$e7 = peg$classExpectation([["a", "z"], ["A", "Z"], ["0", "9"]], false, false);
      var peg$e8 = peg$classExpectation(["<", ">", "&", "\n"], true, false);
      var peg$e9 = peg$literalExpectation("\n", false);
      var peg$e10 = peg$literalExpectation("&gt;", false);
      var peg$e11 = peg$literalExpectation("&nbsp;", false);
      var peg$e12 = peg$literalExpectation("&lt;", false);
      var peg$e13 = peg$literalExpectation("&amp;", false);
      var peg$e14 = peg$literalExpectation("&quot;", false);
      var peg$e15 = peg$literalExpectation("&apos;", false);
      var peg$e16 = peg$classExpectation([["0", "9"]], false, false);
      var peg$e17 = peg$literalExpectation("\"\"\"", false);
      var peg$e18 = peg$literalExpectation("'", false);
      var peg$e19 = peg$literalExpectation("\"", false);
      var peg$e20 = peg$literalExpectation("'''", false);
      var peg$e21 = peg$literalExpectation("#", false);
      var peg$e22 = peg$classExpectation(["\"", "'", "\\", "#"], true, false);
      var peg$e23 = peg$literalExpectation("\\0", false);
      var peg$e24 = peg$literalExpectation("\\b", false);
      var peg$e25 = peg$literalExpectation("\\t", false);
      var peg$e26 = peg$literalExpectation("\\n", false);
      var peg$e27 = peg$literalExpectation("\\v", false);
      var peg$e28 = peg$literalExpectation("\\f", false);
      var peg$e29 = peg$literalExpectation("\\r", false);
      var peg$e30 = peg$literalExpectation("\\", false);
      var peg$e31 = peg$anyExpectation();
      var peg$e32 = peg$literalExpectation("{", false);
      var peg$e33 = peg$otherExpectation("Whitespace");
      var peg$e34 = peg$classExpectation([" "], false, false);

      var peg$f0 = function(startTag, content, endTag) {
          
          if (startTag == 'p') return `${content.join('')}\n`;
          return content.join('');
        };
      var peg$f1 = function(name, attributes) {
        if (name == 'br') return '\n';
      };
      var peg$f2 = function(name, attributes) { return name; };
      var peg$f3 = function(name) { return name; };
      var peg$f4 = function(chars) { return chars.join(''); };
      var peg$f5 = function() { return ''; };
      var peg$f6 = function() { return '>'; };
      var peg$f7 = function() { return ' '; };
      var peg$f8 = function() { return '<'; };
      var peg$f9 = function() { return '&'; };
      var peg$f10 = function() { return '"'; };
      var peg$f11 = function() { return "'"; };
      var peg$f12 = function(d) {
            return d.join('');
          };
      var peg$f13 = function(d) { return d.join(''); };
      var peg$f14 = function() { '\0'; };
      var peg$f15 = function() { throw new SyntaxError ['string data'], line(), column() };
      var peg$f16 = function() { '\b'; };
      var peg$f17 = function() { '\t'; };
      var peg$f18 = function() { '\n'; };
      var peg$f19 = function() { '\v'; };
      var peg$f20 = function() { '\f'; };
      var peg$f21 = function() { '\r'; };
      var peg$f22 = function(c) { };

      var peg$currPos = 0;
      var peg$posDetailsCache = [{ line: 1, column: 1 }];
      var peg$maxFailPos = 0;
      var peg$maxFailExpected = [];
      var peg$silentFails = 0;

      var peg$result;

      if ("startRule" in options) {
        if (!(options.startRule in peg$startRuleFunctions)) {
          throw new Error("Can't start parsing from rule \"" + options.startRule + "\".");
        }

        peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
      }

      function peg$literalExpectation(text, ignoreCase) {
        return { type: "literal", text: text, ignoreCase: ignoreCase };
      }

      function peg$classExpectation(parts, inverted, ignoreCase) {
        return { type: "class", parts: parts, inverted: inverted, ignoreCase: ignoreCase };
      }

      function peg$anyExpectation() {
        return { type: "any" };
      }

      function peg$endExpectation() {
        return { type: "end" };
      }

      function peg$otherExpectation(description) {
        return { type: "other", description: description };
      }

      function peg$computePosDetails(pos) {
        var details = peg$posDetailsCache[pos];
        var p;

        if (details) {
          return details;
        } else {
          p = pos - 1;
          while (!peg$posDetailsCache[p]) {
            p--;
          }

          details = peg$posDetailsCache[p];
          details = {
            line: details.line,
            column: details.column
          };

          while (p < pos) {
            if (input.charCodeAt(p) === 10) {
              details.line++;
              details.column = 1;
            } else {
              details.column++;
            }

            p++;
          }

          peg$posDetailsCache[pos] = details;

          return details;
        }
      }

      function peg$computeLocation(startPos, endPos) {
        var startPosDetails = peg$computePosDetails(startPos);
        var endPosDetails = peg$computePosDetails(endPos);

        return {
          source: peg$source,
          start: {
            offset: startPos,
            line: startPosDetails.line,
            column: startPosDetails.column
          },
          end: {
            offset: endPos,
            line: endPosDetails.line,
            column: endPosDetails.column
          }
        };
      }

      function peg$fail(expected) {
        if (peg$currPos < peg$maxFailPos) { return; }

        if (peg$currPos > peg$maxFailPos) {
          peg$maxFailPos = peg$currPos;
          peg$maxFailExpected = [];
        }

        peg$maxFailExpected.push(expected);
      }

      function peg$buildStructuredError(expected, found, location) {
        return new peg$SyntaxError(
          peg$SyntaxError.buildMessage(expected, found),
          expected,
          found,
          location
        );
      }

      function peg$parseContent() {
        var s0, s1;

        s0 = [];
        s1 = peg$parseBalancedTag();
        if (s1 === peg$FAILED) {
          s1 = peg$parseSelfClosingTag();
          if (s1 === peg$FAILED) {
            s1 = peg$parseText();
            if (s1 === peg$FAILED) {
              s1 = peg$parseEscapedChar();
            }
          }
        }
        while (s1 !== peg$FAILED) {
          s0.push(s1);
          s1 = peg$parseBalancedTag();
          if (s1 === peg$FAILED) {
            s1 = peg$parseSelfClosingTag();
            if (s1 === peg$FAILED) {
              s1 = peg$parseText();
              if (s1 === peg$FAILED) {
                s1 = peg$parseEscapedChar();
              }
            }
          }
        }

        return s0;
      }

      function peg$parseBalancedTag() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseStartTag();
        if (s1 !== peg$FAILED) {
          s2 = peg$parseContent();
          if (s2 !== peg$FAILED) {
            s3 = peg$parseEndTag();
            if (s3 !== peg$FAILED) {
              s0 = peg$f0(s1, s2);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseSelfClosingTag() {
        var s0, s1, s3, s4, s5, s6;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 60) {
          s1 = peg$c0;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseTagName();
          if (s3 !== peg$FAILED) {
            s4 = [];
            s5 = peg$parseAttributes();
            while (s5 !== peg$FAILED) {
              s4.push(s5);
              s5 = peg$parseAttributes();
            }
            s5 = peg$parse_();
            if (input.substr(peg$currPos, 2) === peg$c1) {
              s6 = peg$c1;
              peg$currPos += 2;
            } else {
              s6 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e1); }
            }
            if (s6 !== peg$FAILED) {
              s0 = peg$f1(s3);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseStartTag() {
        var s0, s1, s3, s4, s5, s6;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 60) {
          s1 = peg$c0;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e0); }
        }
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseTagName();
          if (s3 !== peg$FAILED) {
            s4 = [];
            s5 = peg$parseAttributes();
            while (s5 !== peg$FAILED) {
              s4.push(s5);
              s5 = peg$parseAttributes();
            }
            s5 = peg$parse_();
            if (input.charCodeAt(peg$currPos) === 62) {
              s6 = peg$c2;
              peg$currPos++;
            } else {
              s6 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e2); }
            }
            if (s6 !== peg$FAILED) {
              s0 = peg$f2(s3);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseEndTag() {
        var s0, s1, s3, s5;

        s0 = peg$currPos;
        if (input.substr(peg$currPos, 2) === peg$c3) {
          s1 = peg$c3;
          peg$currPos += 2;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e3); }
        }
        if (s1 !== peg$FAILED) {
          peg$parse_();
          s3 = peg$parseTagName();
          if (s3 !== peg$FAILED) {
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 62) {
              s5 = peg$c2;
              peg$currPos++;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e2); }
            }
            if (s5 !== peg$FAILED) {
              s0 = peg$f3(s3);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseAttributes() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 32) {
          s1 = peg$c4;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e4); }
        }
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parseAttribute();
          while (s3 !== peg$FAILED) {
            s2.push(s3);
            s3 = peg$parseAttribute();
          }
          s1 = [s1, s2];
          s0 = s1;
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseAttribute() {
        var s0;

        s0 = peg$parseValuedAttribute();
        if (s0 === peg$FAILED) {
          s0 = peg$parseValuelessAttribute();
        }

        return s0;
      }

      function peg$parseValuedAttribute() {
        var s0, s1, s2, s3;

        s0 = peg$currPos;
        s1 = peg$parseAttributeName();
        if (s1 !== peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 61) {
            s2 = peg$c5;
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e5); }
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$parseAttributeValue();
            if (s3 !== peg$FAILED) {
              s1 = [s1, s2, s3];
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseValuelessAttribute() {
        var s0;

        s0 = peg$parseAttributeName();

        return s0;
      }

      function peg$parseAttributeName() {
        var s0, s1;

        s0 = [];
        if (peg$r0.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e6); }
        }
        if (s1 !== peg$FAILED) {
          while (s1 !== peg$FAILED) {
            s0.push(s1);
            if (peg$r0.test(input.charAt(peg$currPos))) {
              s1 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s1 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e6); }
            }
          }
        } else {
          s0 = peg$FAILED;
        }

        return s0;
      }

      function peg$parseAttributeValue() {
        var s0;

        s0 = peg$parseQuotedAttributeValue();
        if (s0 === peg$FAILED) {
          s0 = peg$parseUnquotedAttributeValue();
        }

        return s0;
      }

      function peg$parseQuotedAttributeValue() {
        var s0;

        s0 = peg$parseQuotedString();

        return s0;
      }

      function peg$parseUnquotedAttributeValue() {
        var s0, s1;

        s0 = [];
        s1 = peg$parsedecimalDigit();
        while (s1 !== peg$FAILED) {
          s0.push(s1);
          s1 = peg$parsedecimalDigit();
        }

        return s0;
      }

      function peg$parseTagName() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r1.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e7); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r1.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e7); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s1 = peg$f4(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseText() {
        var s0, s1, s2;

        s0 = peg$currPos;
        s1 = [];
        if (peg$r2.test(input.charAt(peg$currPos))) {
          s2 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e8); }
        }
        if (s2 !== peg$FAILED) {
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            if (peg$r2.test(input.charAt(peg$currPos))) {
              s2 = input.charAt(peg$currPos);
              peg$currPos++;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e8); }
            }
          }
        } else {
          s1 = peg$FAILED;
        }
        if (s1 !== peg$FAILED) {
          s1 = peg$f4(s1);
        }
        s0 = s1;

        return s0;
      }

      function peg$parseEscapedChar() {
        var s0, s1;

        s0 = peg$currPos;
        if (input.charCodeAt(peg$currPos) === 10) {
          s1 = peg$c6;
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e9); }
        }
        if (s1 !== peg$FAILED) {
          s1 = peg$f5();
        }
        s0 = s1;
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          if (input.substr(peg$currPos, 4) === peg$c7) {
            s1 = peg$c7;
            peg$currPos += 4;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e10); }
          }
          if (s1 !== peg$FAILED) {
            s1 = peg$f6();
          }
          s0 = s1;
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            if (input.substr(peg$currPos, 6) === peg$c8) {
              s1 = peg$c8;
              peg$currPos += 6;
            } else {
              s1 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e11); }
            }
            if (s1 !== peg$FAILED) {
              s1 = peg$f7();
            }
            s0 = s1;
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              if (input.substr(peg$currPos, 4) === peg$c9) {
                s1 = peg$c9;
                peg$currPos += 4;
              } else {
                s1 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e12); }
              }
              if (s1 !== peg$FAILED) {
                s1 = peg$f8();
              }
              s0 = s1;
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                if (input.substr(peg$currPos, 5) === peg$c10) {
                  s1 = peg$c10;
                  peg$currPos += 5;
                } else {
                  s1 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e13); }
                }
                if (s1 !== peg$FAILED) {
                  s1 = peg$f9();
                }
                s0 = s1;
                if (s0 === peg$FAILED) {
                  s0 = peg$currPos;
                  if (input.substr(peg$currPos, 6) === peg$c11) {
                    s1 = peg$c11;
                    peg$currPos += 6;
                  } else {
                    s1 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e14); }
                  }
                  if (s1 !== peg$FAILED) {
                    s1 = peg$f10();
                  }
                  s0 = s1;
                  if (s0 === peg$FAILED) {
                    s0 = peg$currPos;
                    if (input.substr(peg$currPos, 6) === peg$c12) {
                      s1 = peg$c12;
                      peg$currPos += 6;
                    } else {
                      s1 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e15); }
                    }
                    if (s1 !== peg$FAILED) {
                      s1 = peg$f11();
                    }
                    s0 = s1;
                  }
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parsedecimalDigit() {
        var s0;

        if (peg$r3.test(input.charAt(peg$currPos))) {
          s0 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s0 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e16); }
        }

        return s0;
      }

      function peg$parseQuotedString() {
        var s0, s1, s2, s3, s4, s5, s6, s7, s8;

        s0 = peg$currPos;
        if (input.substr(peg$currPos, 3) === peg$c13) {
          s1 = peg$c13;
          peg$currPos += 3;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e17); }
        }
        if (s1 !== peg$FAILED) {
          s2 = [];
          s3 = peg$parsestringData();
          if (s3 === peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 39) {
              s3 = peg$c14;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e18); }
            }
            if (s3 === peg$FAILED) {
              s3 = peg$currPos;
              s4 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 34) {
                s5 = peg$c15;
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e19); }
              }
              if (s5 !== peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 34) {
                  s6 = peg$c15;
                  peg$currPos++;
                } else {
                  s6 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e19); }
                }
                if (s6 === peg$FAILED) {
                  s6 = null;
                }
                s7 = peg$currPos;
                peg$silentFails++;
                if (input.charCodeAt(peg$currPos) === 34) {
                  s8 = peg$c15;
                  peg$currPos++;
                } else {
                  s8 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e19); }
                }
                peg$silentFails--;
                if (s8 === peg$FAILED) {
                  s7 = undefined;
                } else {
                  peg$currPos = s7;
                  s7 = peg$FAILED;
                }
                if (s7 !== peg$FAILED) {
                  s5 = [s5, s6, s7];
                  s4 = s5;
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
              } else {
                peg$currPos = s4;
                s4 = peg$FAILED;
              }
              if (s4 !== peg$FAILED) {
                s3 = input.substring(s3, peg$currPos);
              } else {
                s3 = s4;
              }
            }
          }
          if (s3 !== peg$FAILED) {
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsestringData();
              if (s3 === peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 39) {
                  s3 = peg$c14;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e18); }
                }
                if (s3 === peg$FAILED) {
                  s3 = peg$currPos;
                  s4 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 34) {
                    s5 = peg$c15;
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e19); }
                  }
                  if (s5 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 34) {
                      s6 = peg$c15;
                      peg$currPos++;
                    } else {
                      s6 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e19); }
                    }
                    if (s6 === peg$FAILED) {
                      s6 = null;
                    }
                    s7 = peg$currPos;
                    peg$silentFails++;
                    if (input.charCodeAt(peg$currPos) === 34) {
                      s8 = peg$c15;
                      peg$currPos++;
                    } else {
                      s8 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e19); }
                    }
                    peg$silentFails--;
                    if (s8 === peg$FAILED) {
                      s7 = undefined;
                    } else {
                      peg$currPos = s7;
                      s7 = peg$FAILED;
                    }
                    if (s7 !== peg$FAILED) {
                      s5 = [s5, s6, s7];
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 !== peg$FAILED) {
                    s3 = input.substring(s3, peg$currPos);
                  } else {
                    s3 = s4;
                  }
                }
              }
            }
          } else {
            s2 = peg$FAILED;
          }
          if (s2 !== peg$FAILED) {
            if (input.substr(peg$currPos, 3) === peg$c13) {
              s3 = peg$c13;
              peg$currPos += 3;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e17); }
            }
            if (s3 !== peg$FAILED) {
              s0 = peg$f12(s2);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          if (input.substr(peg$currPos, 3) === peg$c16) {
            s1 = peg$c16;
            peg$currPos += 3;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e20); }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsestringData();
            if (s3 === peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 34) {
                s3 = peg$c15;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e19); }
              }
              if (s3 === peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 35) {
                  s3 = peg$c17;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e21); }
                }
                if (s3 === peg$FAILED) {
                  s3 = peg$currPos;
                  s4 = peg$currPos;
                  if (input.charCodeAt(peg$currPos) === 39) {
                    s5 = peg$c14;
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e18); }
                  }
                  if (s5 !== peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 39) {
                      s6 = peg$c14;
                      peg$currPos++;
                    } else {
                      s6 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e18); }
                    }
                    if (s6 === peg$FAILED) {
                      s6 = null;
                    }
                    s7 = peg$currPos;
                    peg$silentFails++;
                    if (input.charCodeAt(peg$currPos) === 39) {
                      s8 = peg$c14;
                      peg$currPos++;
                    } else {
                      s8 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e18); }
                    }
                    peg$silentFails--;
                    if (s8 === peg$FAILED) {
                      s7 = undefined;
                    } else {
                      peg$currPos = s7;
                      s7 = peg$FAILED;
                    }
                    if (s7 !== peg$FAILED) {
                      s5 = [s5, s6, s7];
                      s4 = s5;
                    } else {
                      peg$currPos = s4;
                      s4 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                  if (s4 !== peg$FAILED) {
                    s3 = input.substring(s3, peg$currPos);
                  } else {
                    s3 = s4;
                  }
                }
              }
            }
            if (s3 !== peg$FAILED) {
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parsestringData();
                if (s3 === peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 34) {
                    s3 = peg$c15;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e19); }
                  }
                  if (s3 === peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 35) {
                      s3 = peg$c17;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e21); }
                    }
                    if (s3 === peg$FAILED) {
                      s3 = peg$currPos;
                      s4 = peg$currPos;
                      if (input.charCodeAt(peg$currPos) === 39) {
                        s5 = peg$c14;
                        peg$currPos++;
                      } else {
                        s5 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e18); }
                      }
                      if (s5 !== peg$FAILED) {
                        if (input.charCodeAt(peg$currPos) === 39) {
                          s6 = peg$c14;
                          peg$currPos++;
                        } else {
                          s6 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e18); }
                        }
                        if (s6 === peg$FAILED) {
                          s6 = null;
                        }
                        s7 = peg$currPos;
                        peg$silentFails++;
                        if (input.charCodeAt(peg$currPos) === 39) {
                          s8 = peg$c14;
                          peg$currPos++;
                        } else {
                          s8 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e18); }
                        }
                        peg$silentFails--;
                        if (s8 === peg$FAILED) {
                          s7 = undefined;
                        } else {
                          peg$currPos = s7;
                          s7 = peg$FAILED;
                        }
                        if (s7 !== peg$FAILED) {
                          s5 = [s5, s6, s7];
                          s4 = s5;
                        } else {
                          peg$currPos = s4;
                          s4 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s4;
                        s4 = peg$FAILED;
                      }
                      if (s4 !== peg$FAILED) {
                        s3 = input.substring(s3, peg$currPos);
                      } else {
                        s3 = s4;
                      }
                    }
                  }
                }
              }
            } else {
              s2 = peg$FAILED;
            }
            if (s2 !== peg$FAILED) {
              if (input.substr(peg$currPos, 3) === peg$c16) {
                s3 = peg$c16;
                peg$currPos += 3;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e20); }
              }
              if (s3 !== peg$FAILED) {
                s0 = peg$f12(s2);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            if (input.charCodeAt(peg$currPos) === 34) {
              s1 = peg$c15;
              peg$currPos++;
            } else {
              s1 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e19); }
            }
            if (s1 !== peg$FAILED) {
              s2 = [];
              s3 = peg$parsestringData();
              if (s3 === peg$FAILED) {
                if (input.charCodeAt(peg$currPos) === 39) {
                  s3 = peg$c14;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e18); }
                }
              }
              while (s3 !== peg$FAILED) {
                s2.push(s3);
                s3 = peg$parsestringData();
                if (s3 === peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 39) {
                    s3 = peg$c14;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e18); }
                  }
                }
              }
              if (input.charCodeAt(peg$currPos) === 34) {
                s3 = peg$c15;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e19); }
              }
              if (s3 !== peg$FAILED) {
                s0 = peg$f13(s2);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              if (input.charCodeAt(peg$currPos) === 39) {
                s1 = peg$c14;
                peg$currPos++;
              } else {
                s1 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e18); }
              }
              if (s1 !== peg$FAILED) {
                s2 = [];
                s3 = peg$parsestringData();
                if (s3 === peg$FAILED) {
                  if (input.charCodeAt(peg$currPos) === 34) {
                    s3 = peg$c15;
                    peg$currPos++;
                  } else {
                    s3 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e19); }
                  }
                  if (s3 === peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 35) {
                      s3 = peg$c17;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e21); }
                    }
                  }
                }
                while (s3 !== peg$FAILED) {
                  s2.push(s3);
                  s3 = peg$parsestringData();
                  if (s3 === peg$FAILED) {
                    if (input.charCodeAt(peg$currPos) === 34) {
                      s3 = peg$c15;
                      peg$currPos++;
                    } else {
                      s3 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e19); }
                    }
                    if (s3 === peg$FAILED) {
                      if (input.charCodeAt(peg$currPos) === 35) {
                        s3 = peg$c17;
                        peg$currPos++;
                      } else {
                        s3 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e21); }
                      }
                    }
                  }
                }
                if (input.charCodeAt(peg$currPos) === 39) {
                  s3 = peg$c14;
                  peg$currPos++;
                } else {
                  s3 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e18); }
                }
                if (s3 !== peg$FAILED) {
                  s0 = peg$f13(s2);
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            }
          }
        }

        return s0;
      }

      function peg$parsestringData() {
        var s0, s1, s2, s3;

        if (peg$r4.test(input.charAt(peg$currPos))) {
          s0 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s0 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e22); }
        }
        if (s0 === peg$FAILED) {
          s0 = peg$currPos;
          if (input.substr(peg$currPos, 2) === peg$c18) {
            s1 = peg$c18;
            peg$currPos += 2;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e23); }
          }
          if (s1 !== peg$FAILED) {
            s2 = peg$currPos;
            peg$silentFails++;
            s3 = peg$parsedecimalDigit();
            peg$silentFails--;
            if (s3 === peg$FAILED) {
              s2 = undefined;
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
            if (s2 !== peg$FAILED) {
              s0 = peg$f14();
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            if (input.substr(peg$currPos, 2) === peg$c18) {
              s1 = peg$c18;
              peg$currPos += 2;
            } else {
              s1 = peg$FAILED;
              if (peg$silentFails === 0) { peg$fail(peg$e23); }
            }
            if (s1 !== peg$FAILED) {
              s2 = peg$currPos;
              peg$silentFails++;
              s3 = peg$parsedecimalDigit();
              peg$silentFails--;
              if (s3 !== peg$FAILED) {
                peg$currPos = s2;
                s2 = undefined;
              } else {
                s2 = peg$FAILED;
              }
              if (s2 !== peg$FAILED) {
                s0 = peg$f15();
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
            if (s0 === peg$FAILED) {
              s0 = peg$currPos;
              if (input.substr(peg$currPos, 2) === peg$c19) {
                s1 = peg$c19;
                peg$currPos += 2;
              } else {
                s1 = peg$FAILED;
                if (peg$silentFails === 0) { peg$fail(peg$e24); }
              }
              if (s1 !== peg$FAILED) {
                s1 = peg$f16();
              }
              s0 = s1;
              if (s0 === peg$FAILED) {
                s0 = peg$currPos;
                if (input.substr(peg$currPos, 2) === peg$c20) {
                  s1 = peg$c20;
                  peg$currPos += 2;
                } else {
                  s1 = peg$FAILED;
                  if (peg$silentFails === 0) { peg$fail(peg$e25); }
                }
                if (s1 !== peg$FAILED) {
                  s1 = peg$f17();
                }
                s0 = s1;
                if (s0 === peg$FAILED) {
                  s0 = peg$currPos;
                  if (input.substr(peg$currPos, 2) === peg$c21) {
                    s1 = peg$c21;
                    peg$currPos += 2;
                  } else {
                    s1 = peg$FAILED;
                    if (peg$silentFails === 0) { peg$fail(peg$e26); }
                  }
                  if (s1 !== peg$FAILED) {
                    s1 = peg$f18();
                  }
                  s0 = s1;
                  if (s0 === peg$FAILED) {
                    s0 = peg$currPos;
                    if (input.substr(peg$currPos, 2) === peg$c22) {
                      s1 = peg$c22;
                      peg$currPos += 2;
                    } else {
                      s1 = peg$FAILED;
                      if (peg$silentFails === 0) { peg$fail(peg$e27); }
                    }
                    if (s1 !== peg$FAILED) {
                      s1 = peg$f19();
                    }
                    s0 = s1;
                    if (s0 === peg$FAILED) {
                      s0 = peg$currPos;
                      if (input.substr(peg$currPos, 2) === peg$c23) {
                        s1 = peg$c23;
                        peg$currPos += 2;
                      } else {
                        s1 = peg$FAILED;
                        if (peg$silentFails === 0) { peg$fail(peg$e28); }
                      }
                      if (s1 !== peg$FAILED) {
                        s1 = peg$f20();
                      }
                      s0 = s1;
                      if (s0 === peg$FAILED) {
                        s0 = peg$currPos;
                        if (input.substr(peg$currPos, 2) === peg$c24) {
                          s1 = peg$c24;
                          peg$currPos += 2;
                        } else {
                          s1 = peg$FAILED;
                          if (peg$silentFails === 0) { peg$fail(peg$e29); }
                        }
                        if (s1 !== peg$FAILED) {
                          s1 = peg$f21();
                        }
                        s0 = s1;
                        if (s0 === peg$FAILED) {
                          s0 = peg$currPos;
                          if (input.charCodeAt(peg$currPos) === 92) {
                            s1 = peg$c25;
                            peg$currPos++;
                          } else {
                            s1 = peg$FAILED;
                            if (peg$silentFails === 0) { peg$fail(peg$e30); }
                          }
                          if (s1 !== peg$FAILED) {
                            if (input.length > peg$currPos) {
                              s2 = input.charAt(peg$currPos);
                              peg$currPos++;
                            } else {
                              s2 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e31); }
                            }
                            if (s2 !== peg$FAILED) {
                              s0 = peg$f22();
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                          if (s0 === peg$FAILED) {
                            s0 = peg$currPos;
                            if (input.charCodeAt(peg$currPos) === 35) {
                              s1 = peg$c17;
                              peg$currPos++;
                            } else {
                              s1 = peg$FAILED;
                              if (peg$silentFails === 0) { peg$fail(peg$e21); }
                            }
                            if (s1 !== peg$FAILED) {
                              s2 = peg$currPos;
                              peg$silentFails++;
                              if (input.charCodeAt(peg$currPos) === 123) {
                                s3 = peg$c26;
                                peg$currPos++;
                              } else {
                                s3 = peg$FAILED;
                                if (peg$silentFails === 0) { peg$fail(peg$e32); }
                              }
                              peg$silentFails--;
                              if (s3 === peg$FAILED) {
                                s2 = undefined;
                              } else {
                                peg$currPos = s2;
                                s2 = peg$FAILED;
                              }
                              if (s2 !== peg$FAILED) {
                                s0 = peg$f22();
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }

        return s0;
      }

      function peg$parse_() {
        var s0, s1;

        peg$silentFails++;
        s0 = [];
        if (peg$r5.test(input.charAt(peg$currPos))) {
          s1 = input.charAt(peg$currPos);
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) { peg$fail(peg$e34); }
        }
        while (s1 !== peg$FAILED) {
          s0.push(s1);
          if (peg$r5.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) { peg$fail(peg$e34); }
          }
        }
        peg$silentFails--;
        s1 = peg$FAILED;
        if (peg$silentFails === 0) { peg$fail(peg$e33); }

        return s0;
      }

      peg$result = peg$startRuleFunction();

      if (peg$result !== peg$FAILED && peg$currPos === input.length) {
        return peg$result;
      } else {
        if (peg$result !== peg$FAILED && peg$currPos < input.length) {
          peg$fail(peg$endExpectation());
        }

        throw peg$buildStructuredError(
          peg$maxFailExpected,
          peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
          peg$maxFailPos < input.length
            ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1)
            : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
        );
      }
    }

    var peggyhtml2text = {
      SyntaxError: peg$SyntaxError,
      parse: peg$parse
    };

    class Html2Text {
        convert(call) {
            try {
                const result = peggyhtml2text.parse(call);
                // replace nbsp char 160 to normal space
                return result.join('').replace(String.fromCharCode(160), ' ');
            }
            catch (error) {
                const se = error;
                if (se.location) {
                    const loc = se.location;
                    const before = call.substring(Math.max(0, loc.start.offset - 100), loc.start.offset);
                    const start = loc.start.offset;
                    const end = loc.end.offset;
                    let content = call.substring(start, end);
                    if (end - start > 200) {
                        content = call.substring(start, start + 100) + '||<||stripped||>||' + call.substring(end - 100, end);
                    }
                    const after = call.substring(loc.end.offset, Math.min(call.length, loc.end.offset + 100));
                    const errorLocation = `Lines from ${loc.start.line} to ${loc.end.line}', columns from ${loc.start.column} to ${loc.end.column}, FileOffset from ${loc.start.offset} to ${loc.end.offset} \nText:>>>>\n${before}||>|${content}|<||${after}\n<<<<`;
                    throw Error(`Error '${se}' at location '${errorLocation}'`);
                }
                throw error;
            }
        }
    }
    const html2text = new Html2Text();

    /**
     * Result of a Tablesmith call evalutation, can contain one or many results
     * from the evaluation of the same table.
     */
    class CallResult {
        constructor(callValues) {
            this.results = [];
            this.errorMessage = '';
            if (typeof callValues === 'string')
                this.call = callValues;
            else
                this.tableCallValues = callValues;
        }
        /**
         * Checks if result is error or not.
         * @returns boolean if result evaluation encountered an error.
         */
        isError() {
            return this.errorMessage !== undefined && this.errorMessage.length > 0;
        }
        /**
         * Sets Error message, if an error did occur while result was evaluated.
         * @param message to set as error message.
         */
        setErrorMessage(message) {
            this.errorMessage = message;
        }
        /**
         * Returns the error message for this result.
         * @returns error message of this result, empty string if no error.
         */
        getErrorMessage() {
            return this.errorMessage;
        }
        /**
         * Iterates of all results with given callback function.
         * @param callbackFn for iteration.
         */
        forEach(callbackFn) {
            this.results
                .map((r) => {
                return r.result;
            })
                .forEach(callbackFn);
        }
        /**
         * Converts result to string.
         * @returns string representation of this result.
         */
        asString() {
            const array = this.results.map((r) => {
                return r.result.asString();
            });
            return array.length === 1 ? array[0] : array;
        }
        /**
         * Adds given result to collection.
         * @param result to add to collection.
         */
        push(evalcontext, result) {
            this.results.push({ evalcontext: evalcontext, result: result });
        }
        /**
         * Retrieves result.
         * @param index to get result for.
         * @returns TSExpressionResult for index.
         */
        get(index) {
            return this.results[index].result;
        }
        /**
         * Retrieves evalcontext.
         * @param index to get evalcontext for.
         * @returns EvaluationContext for index.
         */
        getEvalcontext(index) {
            return this.results[index].evalcontext;
        }
        /**
         * Returns number of results.
         * @returns number of results contained.
         */
        size() {
            return this.results.length;
        }
    }

    // eslint:disable
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-nocheck
    /**
     * A standalone, pure JavaScript implementation of the Mersenne Twister pseudo random number generator.
     *
     * @author Raphael Pigulla <pigulla@four66.com>
     * @version 0.2.3
     * @license
     * Copyright (C) 1997 - 2002, Makoto Matsumoto and Takuji Nishimura,
     * All rights reserved.
     *
     * Redistribution and use in source and binary forms, with or without
     * modification, are permitted provided that the following conditions
     * are met:
     *
     * 1. Redistributions of source code must retain the above copyright
     * notice, this list of conditions and the following disclaimer.
     *
     * 2. Redistributions in binary form must reproduce the above copyright
     * notice, this list of conditions and the following disclaimer in the
     * documentation and/or other materials provided with the distribution.
     *
     * 3. The names of its contributors may not be used to endorse or promote
     * products derived from this software without specific prior written
     * permission.
     *
     * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
     * "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
     * LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
     * A PARTICULAR PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL THE COPYRIGHT OWNER OR
     * CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
     * EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
     * PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
     * PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
     * LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
     * NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
     * SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
     */
    class MersenneTwister {
        /**
         * Instantiates a new Mersenne Twister.
         * @param {number} [seed]   The initial seed value, if not provided the current timestamp will be used.
         * @constructor
         */
        constructor(seed) {
            // Initial values
            this.MAX_INT = 4294967296.0;
            this.N = 624;
            this.M = 397;
            this.UPPER_MASK = 0x80000000;
            this.LOWER_MASK = 0x7fffffff;
            this.MATRIX_A = 0x9908b0df;
            // Initialize sequences
            this.mt = new Array(this.N);
            this.mti = this.N + 1;
            this.SEED = this.seed(seed !== null && seed !== void 0 ? seed : new Date().getTime());
        }
        /**
         * Initializes the state vector by using one unsigned 32-bit integer "seed", which may be zero.
         *
         * @since 0.1.0
         * @param {number} seed The seed value.
         */
        seed(seed) {
            this.SEED = seed;
            let s;
            this.mt[0] = seed >>> 0;
            for (this.mti = 1; this.mti < this.N; this.mti++) {
                s = this.mt[this.mti - 1] ^ (this.mt[this.mti - 1] >>> 30);
                this.mt[this.mti] = ((((s & 0xffff0000) >>> 16) * 1812433253) << 16) + (s & 0x0000ffff) * 1812433253 + this.mti;
                this.mt[this.mti] >>>= 0;
            }
            return seed;
        }
        /**
         * Initializes the state vector by using an array key[] of unsigned 32-bit integers of the specified length. If
         * length is smaller than 624, then each array of 32-bit integers gives distinct initial state vector. This is
         * useful if you want a larger seed space than 32-bit word.
         *
         * @since 0.1.0
         * @param {array} vector The seed vector.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        seedArray(vector) {
            let i = 1, j = 0, k = this.N > vector.length ? this.N : vector.length, s;
            this.seed(19650218);
            for (; k > 0; k--) {
                s = this.mt[i - 1] ^ (this.mt[i - 1] >>> 30);
                this.mt[i] =
                    (this.mt[i] ^ (((((s & 0xffff0000) >>> 16) * 1664525) << 16) + (s & 0x0000ffff) * 1664525)) + vector[j] + j;
                this.mt[i] >>>= 0;
                i++;
                j++;
                if (i >= this.N) {
                    this.mt[0] = this.mt[this.N - 1];
                    i = 1;
                }
                if (j >= vector.length) {
                    j = 0;
                }
            }
            for (k = this.N - 1; k; k--) {
                s = this.mt[i - 1] ^ (this.mt[i - 1] >>> 30);
                this.mt[i] =
                    (this.mt[i] ^ (((((s & 0xffff0000) >>> 16) * 1566083941) << 16) + (s & 0x0000ffff) * 1566083941)) - i;
                this.mt[i] >>>= 0;
                i++;
                if (i >= this.N) {
                    this.mt[0] = this.mt[this.N - 1];
                    i = 1;
                }
            }
            this.mt[0] = 0x80000000;
        }
        /**
         * Generates a random unsigned 32-bit integer.
         *
         * @since 0.1.0
         * @returns {number}
         */
        int() {
            let y, kk, 
            // eslint-disable-next-line prefer-const
            mag01 = [0, this.MATRIX_A];
            if (this.mti >= this.N) {
                if (this.mti === this.N + 1) {
                    this.seed(5489);
                }
                for (kk = 0; kk < this.N - this.M; kk++) {
                    y = (this.mt[kk] & this.UPPER_MASK) | (this.mt[kk + 1] & this.LOWER_MASK);
                    this.mt[kk] = this.mt[kk + this.M] ^ (y >>> 1) ^ mag01[y & 1];
                }
                for (; kk < this.N - 1; kk++) {
                    y = (this.mt[kk] & this.UPPER_MASK) | (this.mt[kk + 1] & this.LOWER_MASK);
                    this.mt[kk] = this.mt[kk + (this.M - this.N)] ^ (y >>> 1) ^ mag01[y & 1];
                }
                y = (this.mt[this.N - 1] & this.UPPER_MASK) | (this.mt[0] & this.LOWER_MASK);
                this.mt[this.N - 1] = this.mt[this.M - 1] ^ (y >>> 1) ^ mag01[y & 1];
                this.mti = 0;
            }
            y = this.mt[this.mti++];
            y ^= y >>> 11;
            y ^= (y << 7) & 0x9d2c5680;
            y ^= (y << 15) & 0xefc60000;
            y ^= y >>> 18;
            return y >>> 0;
        }
        /**
         * Generates a random unsigned 31-bit integer.
         *
         * @since 0.1.0
         * @returns {number}
         */
        int31() {
            return this.int() >>> 1;
        }
        /**
         * Generates a random real in the interval [0;1] with 32-bit resolution.
         *
         * @since 0.1.0
         * @returns {number}
         */
        real() {
            return this.int() * (1.0 / (this.MAX_INT - 1));
        }
        /**
         * Generates a random real in the interval ]0;1[ with 32-bit resolution.
         *
         * @since 0.1.0
         * @returns {number}
         */
        realx() {
            return (this.int() + 0.5) * (1.0 / this.MAX_INT);
        }
        /**
         * Generates a random real in the interval [0;1[ with 32-bit resolution.
         *
         * @since 0.1.0
         * @returns {number}
         */
        rnd() {
            return this.int() * (1.0 / this.MAX_INT);
        }
        /**
         * Generates a random real in the interval [0;1[ with 32-bit resolution.
         *
         * Same as .rnd() method - for consistency with Math.random() interface.
         *
         * @since 0.2.0
         * @returns {number}
         */
        random() {
            return this.rnd();
        }
        /**
         * Generates a random real in the interval [0;1[ with 53-bit resolution.
         *
         * @since 0.1.0
         * @returns {number}
         */
        rndHiRes() {
            const a = this.int() >>> 5;
            const b = this.int() >>> 6;
            return (a * 67108864.0 + b) * (1.0 / 9007199254740992.0);
        }
        /**
         * A pseudo-normal distribution using the Box-Muller transform.
         * @param {number} mu     The normal distribution mean
         * @param {number} sigma  The normal distribution standard deviation
         * @returns {number}
         */
        normal(mu, sigma) {
            let u = 0;
            while (u === 0)
                u = this.random(); //Converting [0,1) to (0,1)
            let v = 0;
            while (v === 0)
                v = this.random(); //Converting [0,1) to (0,1)
            const n = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
            return n * sigma + mu;
        }
        /**
         * A factory method for generating random uniform rolls
         * @return {number}
         */
        static random() {
            return twist.random();
        }
        /**
         * A factory method for generating random normal rolls
         * @return {number}
         */
        static normal(...args) {
            return twist.normal(...args);
        }
    }
    const twist = new MersenneTwister(Date.now());

    /**
     * Generates a UUID see: https://stackoverflow.com/questions/105034/how-to-create-a-guid-uuid.
     * @returns UUID.
     */
    function generateUUID() {
        let d = new Date().getTime(); //Timestamp
        let d2 = (typeof performance !== 'undefined' && performance.now && performance.now() * 1000) || 0; //Time in microseconds since page-load or 0 if unsupported
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            let r = Math.random() * 16; //random number between 0 and 16
            if (d > 0) {
                //Use timestamp until depleted
                r = (d + r) % 16 | 0;
                d = Math.floor(d / 16);
            }
            else {
                //Use microseconds since page-load if supported
                r = (d2 + r) % 16 | 0;
                d2 = Math.floor(d2 / 16);
            }
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
        });
    }

    /**
     * Class providing all needed context for an evaluation, including rolling results, Variables and Parameters
     * from tables.
     */
    class EvaluationContext {
        constructor(options) {
            this.variables = new Map();
            this.callTables = [];
            this.lastRolls = new Map();
            this.readStores = (options === null || options === void 0 ? void 0 : options.readStores) ? options.readStores : new Map();
            this.storedRerollables = (options === null || options === void 0 ? void 0 : options.storedRerollables) ? options.storedRerollables : new Map();
            this.storedNotes = (options === null || options === void 0 ? void 0 : options.storedNotes) ? options.storedNotes : new Map();
            this.rerollState = (options === null || options === void 0 ? void 0 : options.rerollState) ? options.rerollState : false;
        }
        /**
         * Clone of EvaluationContext for Rerollable Expressions like Generate or Groups with Reroll Tag.
         * @returns Clone of this EvaluationContext for Rerollable Expressions.
         */
        clone() {
            const clone = new EvaluationContext({
                readStores: this.readStores,
                storedRerollables: this.storedRerollables,
            });
            if (this.inputListCallback)
                clone.registerInputListCallback(this.inputListCallback);
            if (this.inputTextCallback)
                clone.registerInputTextCallback(this.inputTextCallback);
            if (this.msgCallback)
                clone.registerMsgCallback(this.msgCallback);
            if (this.statusCallback)
                clone.registerStatusCallback(this.statusCallback);
            for (const mapTuple of this.variables) {
                const varMap = new Map();
                clone.variables.set(mapTuple[0], varMap);
                for (const varTuple of mapTuple[1]) {
                    varMap.set(varTuple[0], varTuple[1]);
                }
            }
            clone.callTables.push(...this.callTables);
            for (const tuple of this.lastRolls) {
                clone.lastRolls.set(tuple[0], tuple[1]);
            }
            return clone;
        }
        /**
         * Stores given TSExpressionResult under unique ID and returns the ID.
         * @param rerollable to store.
         * @returns id for stored result.
         */
        storeRerollable(rerollable) {
            const id = generateUUID();
            this.storedRerollables.set(id, rerollable);
            return id;
        }
        /**
         * Stores given TSExpressionResult under unique ID and returns the ID.
         * @param note to store.
         * @returns id for stored result.
         */
        storeNote(note) {
            const id = generateUUID();
            this.storedNotes.set(id, note);
            return id;
        }
        /**
         * Returns RerollableTSExpressionResult for UUID.
         * @param uuid to get Rerollable for.
         * @returns rerollable for UUID or undefined, if nothing stored.
         */
        retrieveRerollable(uuid) {
            return this.storedRerollables.get(uuid);
        }
        /**
         * Returns NoteTSExpressionResult for UUID.
         * @param uuid to get Note for.
         * @returns note for UUID or undefined, if nothing stored.
         */
        retrieveNote(uuid) {
            return this.storedNotes.get(uuid);
        }
        /**
         * Sets to reroll state for generate expressions.
         */
        setToReroll() {
            this.rerollState = true;
        }
        /**
         * Checks if state is reroll for generate expressions.
         * @returns boolean true if should be (re)rolled.
         */
        isReroll() {
            return this.rerollState;
        }
        /**
         * Returns the last roll result.
         * @param group to get last roll result for
         * @returns number the last roll for given group.
         */
        getLastRoll(group) {
            const roll = this.lastRolls.get(group);
            if (!roll)
                throw Error(`LastRoll for '${group.name}' not set!`);
            return roll;
        }
        /**
         * Returns the last roll result.
         * @param group to get last roll result for
         * @param roll number to set as last roll for given group.
         */
        setLastRoll(group, roll) {
            this.lastRolls.set(group, roll);
        }
        /**
         * Returns a Tablesmith variable.
         * @param tablename to get variable from.
         * @param variablename to get for table.
         * @returns value of variable can be string, number or undefined.
         */
        getVar(tablename, variablename) {
            const lookupTablename = !tablename ? this.getCurrentCallTablename() : tablename;
            const table = this.variables.get(lookupTablename);
            if (!table || !(table === null || table === void 0 ? void 0 : table.has(variablename)))
                throw Error(`Variable '${variablename}' not defined for Table '${lookupTablename}'`);
            return table.get(variablename);
        }
        /**
         * Pushes the currently evaluated tablename on top of the Stack.
         * @param name tablename to push on top of the current call tablename stack.
         */
        pushCurrentCallTablename(name) {
            this.callTables.push(name);
        }
        /**
         * Removes latest table from current call table stack.
         */
        popCurrentCallTablename() {
            this.callTables.pop();
        }
        /**
         * Returns the current table evaluation is happening in.
         * @returns string tablename for current table evaluation runs in.
         */
        getCurrentCallTablename() {
            return this.callTables[this.callTables.length - 1];
        }
        /**
         * Sets Tablesmith variable to given value.
         * @param tablename to set variable in.
         * @param variablename for variable to set value for.
         * @param value to set, may be string, number or undefined.
         */
        assignVar(tablename, variablename, value) {
            const lookupTablename = !tablename ? this.getCurrentCallTablename() : tablename;
            let table = this.variables.get(lookupTablename);
            if (!table) {
                table = new Map();
                this.variables.set(lookupTablename, table);
            }
            table.set(variablename, value);
        }
        /**
         * Rolls as defined and returns result.
         * @param sides number of sides for die to roll.
         * @returns total of roll.
         */
        roll(sides) {
            const random = twist.random();
            return Math.ceil(random * sides);
        }
        /**
         * Creates DSStore into variable.
         * @param variable to store DSStore in, key to retrieve it later.
         * @param dsStore to store for variable.
         */
        createDSStore(variable, dsStore) {
            this.readStores.set(variable, dsStore);
        }
        /**
         * Reads DSStore into variable.
         * @param variable to store DSStore in, key to retrieve it later.
         * @param storename to read from Backend.
         */
        readDSStore(variable, storename) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.dsStores)
                    throw Error('Could not read DSStore, the DSStores backend is not initialized!');
                const dsStore = yield this.dsStores.get(storename);
                this.createDSStore(variable, dsStore);
            });
        }
        /**
         * Writes DSStore into backend.
         * @param variable of DSStore to write.
         * @param storename to write data to in Backend.
         */
        writeDSStore(variable, storename) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.dsStores)
                    throw Error('Could not write DSStore, the DSStores backend is not initialized!');
                const store = this.readStores.get(variable);
                if (!store)
                    throw Error(`No DSStore defined for variable '${variable}' cannot write to backend '${storename}'!`);
                store.setName(storename);
                yield this.dsStores.save(store);
            });
        }
        /**
         * Returns the value of field in entry at index for named store.
         * @param variable name of varialbe DSStore is saved in.
         * @param index of Entry to get field from.
         * @param fieldName to get.
         * @returns string value of field for entry.
         */
        getDSStoreEntryField(variable, index, fieldName) {
            const store = this.readStores.get(variable);
            if (!store)
                throw Error(`No DSStore defined for variable '${variable}', cannot get field for entry!`);
            const value = store.getEntryField(index, fieldName);
            return value;
        }
        getProperty(o, propertyName) {
            return o[propertyName]; // o[propertyName] is of type T[K]
        }
        /**
         * Calls the InputText callback and returns its result.
         * @param prompt to show as question when asking for input selection.
         * @param defaultValue as index starting at 1.
         * @returns The selected item index 1 based.
         */
        promptForInputList(defaultValue, prompt, options) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.inputListCallback)
                    throw Error('No InputText Callback is set, cannot prompt for text!');
                return this.inputListCallback(defaultValue, prompt, options);
            });
        }
        /**
         * Calls the InputText callback and returns its result.
         * @param prompt to show as question when asking for input text.
         * @param defaultValue for text.
         * @returns The result for the prompt.
         */
        promptForInputText(prompt, defaultValue) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.inputTextCallback)
                    throw Error('No InputText Callback is set, cannot prompt for text!');
                return this.inputTextCallback(prompt, defaultValue);
            });
        }
        /**
         * Shows message prompt to user.
         * @param prompt to show as question when asking for input text.
         */
        promptMsg(prompt) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.msgCallback)
                    throw Error('No Msg Callback is set, cannot prompt message!');
                return this.msgCallback(prompt);
            });
        }
        /**
         * Shows message prompt to user.
         * @param prompt to show as question when asking for input text.
         */
        setStatus(status) {
            return __awaiter(this, void 0, void 0, function* () {
                if (!this.statusCallback)
                    throw Error('No Status Callback is set, cannot set status!');
                return this.statusCallback(status);
            });
        }
        /**
         * Registers the async callback function for InputList.
         * @param callback to register as external input function, if a TS InputList is encountered.
         */
        registerInputListCallback(callback) {
            this.inputListCallback = callback;
        }
        /**
         * Registers the async callback function for InputText.
         * @param callback to register as external input function, if a TS InputText is encountered.
         */
        registerInputTextCallback(callback) {
            this.inputTextCallback = callback;
        }
        /**
         * Registers the async callback function for Msg.
         * @param callback to register as external msg function.
         */
        registerMsgCallback(callback) {
            this.msgCallback = callback;
        }
        /**
         * Registers the async callback function for Status.
         * @param callback to register as external Status function.
         */
        registerStatusCallback(callback) {
            this.statusCallback = callback;
        }
        /**
         * Registers the DSStores to use as backend.
         * @param dsStores to register as backend.
         */
        registerDSStores(dsStores) {
            this.dsStores = dsStores;
        }
    }

    /**
     * The Tablesmith class to setup the Tablesmith environment, contains all parsed tables and provides needed functionality
     * to retrive results.
     */
    class Tablesmith {
        /**
         * Resets to instance without parsed tables, normally only needed for testing purpose.
         */
        reset() {
            tstables.reset();
        }
        /**
         * Roll on a Table and Group and returns evaluated string. Roll can be preset with optional modifier '=' or
         * roll can be modified by a value using '+' or '-' to add modifier to the roll.
         * @param call TableCallValues or Expression to get evaluated Text Result for,
         * form is [Table.Group] or [Group] with potential added modifier in the form "=int", "+int" or "-int".
         * @returns TableResult or TableResult[] single Result or array of results.
         */
        evaluate(call, parameters = []) {
            var _a, _b;
            return __awaiter(this, void 0, void 0, function* () {
                try {
                    const tableCallValues = this.parseEvaluateCall(call);
                    if (!tableCallValues.group)
                        throw Error(`TSTable for name='${tableCallValues.tablename}' does not contain Group='${tableCallValues.groupname}'! call was '${call}'`);
                    const modifier = GroupCallModifierTerm.create(tableCallValues.modifier, tableCallValues.modifierValue);
                    const result = new CallResult(tableCallValues);
                    for (let count = 0; count < tableCallValues.rollCount; count++) {
                        const evalcontext = this.createEvaluationContext();
                        evalcontext.pushCurrentCallTablename(tableCallValues.tablename);
                        if (tableCallValues.parameters)
                            (_a = tableCallValues.table) === null || _a === void 0 ? void 0 : _a.setParametersForEvaluationByIndex(evalcontext, tableCallValues.parameters);
                        (_b = tableCallValues.table) === null || _b === void 0 ? void 0 : _b.setParametersForEvaluationByName(evalcontext, parameters);
                        result.push(evalcontext, yield tableCallValues.group.roll(evalcontext, modifier));
                    }
                    return result;
                }
                catch (error) {
                    const e = error;
                    const result = new CallResult(call);
                    result.setErrorMessage(`Error: ${e.message}`);
                    return result;
                }
            });
        }
        /**
         * Parses an evaluate expressions for Tablesmith.
         * @param expression to parse.
         * @returns TableCallValues to evaluate.
         */
        parseEvaluateCall(call) {
            const tableCallValues = this._createCallValues(call);
            tableCallValues.table = this.tableForName(tableCallValues.tablename);
            if (!tableCallValues.table)
                throw Error(`TSTable for name='${tableCallValues.tablename}' not defined! Expression was '${call}'`);
            tableCallValues.tablename = tableCallValues.table.name; // ensure correct case
            tableCallValues.group = tableCallValues.table.groupForName(tableCallValues.groupname);
            return tableCallValues;
        }
        _createCallValues(call) {
            if (typeof call == 'string') {
                const callValues = new TableCallValues();
                callparser.parse(call, callValues);
                return callValues;
            }
            else {
                return call;
            }
        }
        /**
         * Creates a new EvaluationContext for all tables.
         * @returns EvaluationContext prepared context.
         */
        createEvaluationContext() {
            const context = new EvaluationContext();
            tstables.prepareEvaluationContext(context);
            if (this.inputListCallback)
                context.registerInputListCallback(this.inputListCallback);
            if (this.inputTextCallback)
                context.registerInputTextCallback(this.inputTextCallback);
            if (this.msgCallback)
                context.registerMsgCallback(this.msgCallback);
            if (this.statusCallback)
                context.registerStatusCallback(this.statusCallback);
            if (this.dsStores)
                context.registerDSStores(this.dsStores);
            return context;
        }
        /**
         * Parses table and stores it with given filename as Tablename.
         * @param foldername name of folder table is contained in.
         * @param filename name of file, used as Table name for evaluation.
         * @param fileContent file as a single string to be parsed.
         * @param contentType one of 'plain' default for plain text or 'html' for html text.
         */
        addTable(foldername, filename, fileContent, contentType = 'plain') {
            const tstable = new TSTable(foldername, _stripPathAndExtensions(filename));
            const content = _convertContentType(fileContent, contentType);
            tableparser.parse(content, this._parseOptions(tstable));
            tstables.addTable(tstable);
            return tstable;
        }
        _parseOptions(table) {
            return {
                pf: new TSParserFactory(table),
            };
        }
        /**
         * Searches all tables for table with given name and returns it.
         * @param name of table to retrieve.
         * @returns Table for name or undefined if no table was found.
         */
        tableForName(name) {
            return tstables.tableForName(name);
        }
        /**
         * Registers the async callback function for InputText.
         * @param callback to register as external input function, if a TS InputList is encountered.
         */
        registerInputListCallback(callback) {
            this.inputListCallback = callback;
        }
        /**
         * Registers the async callback function for InputText.
         * @param callback to register as external input function, if a TS InputList is encountered.
         */
        registerInputTextCallback(callback) {
            this.inputTextCallback = callback;
        }
        /**
         * Registers the async callback function for Msg.
         * @param callback to register as external msg function.
         */
        registerMsgCallback(callback) {
            this.msgCallback = callback;
        }
        /**
         * Registers the async status callback function for Status.
         * @param callback to register as external status function.
         */
        registerStatusCallback(callback) {
            this.statusCallback = callback;
        }
        /**
         * Registers DSStores backend for all Dataset operations.
         * @param dsStores to register as external backend.
         */
        registerDSStores(dsStores) {
            this.dsStores = dsStores;
        }
    }
    function _stripPathAndExtensions(filename) {
        return filename.trim().replace('.tab', '');
    }
    /**
     * Converts content to plain text for Tablesmith parsing.
     * @param content to convert to plain text.
     * @param type of input content needed to select converter.
     */
    function _convertContentType(content, type) {
        let converted = content;
        if (type == 'html') {
            let replaced = html2text.convert(content);
            // replace nbsp char 160 to normal space char -> for matching in grammar
            replaced = replaced.replace(String.fromCharCode(160), ' ');
            do {
                converted = replaced;
                replaced = converted.replace('\n\n', '\n');
            } while (converted != replaced);
        }
        return converted;
    }

    exports.CallResult = CallResult;
    exports.TableCallValues = TableCallValues;
    exports.Tablesmith = Tablesmith;

}));
//# sourceMappingURL=tablesmith.umd.js.map
