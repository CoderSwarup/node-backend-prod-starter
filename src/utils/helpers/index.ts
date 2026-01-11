import * as crypto from 'node:crypto'

class Helpers {
  /**
   * Slugify a given string.
   *
   * @param {string} str - The string to be slugified.
   * @return {string} The slugified string.
   */
  Slugify(str: string): string {
    return str
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }
  uuid_v4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })
  }
  Md5Checksum(content: string): string {
    return crypto.createHash('md5').update(content).digest('hex')
  }

  SimpleHash(): string {
    return crypto.randomBytes(32).toString('hex')
  }
}
export default new Helpers()
